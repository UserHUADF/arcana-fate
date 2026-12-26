import { describe, expect, it } from 'vitest'
import { deck } from '../src/domain/data/tarot-deck'
import { draw, matchesSpread, spreads } from '../src/domain/oracle'
import { questionFor } from '../src/domain/reading'
import { tarotRecord } from '../src/domain/record'
import {
  fanCount, start, transition, type Action, type Picking, type Revealing, type Ritual
} from '../src/renderer/src/features/tarot/ritual'

const shuffled: Action = { type: 'shuffle', pile: deck.slice(), chance: 100 }
const settle: Action = { type: 'settle' }
const begin: Action = { type: 'begin' }

function picking(spread: string) {
  const initial = start('怎样准备这次面试？', spread)
  const state = transition(transition(transition(initial, shuffled), settle), begin)
  if (state.phase !== 'draw') throw new Error('未进入抽牌阶段')
  return state
}

function take(state: Picking, index: number) {
  const slot = spreads[state.intention.spread].slots[state.picks.length]
  const result = draw(state.pile, index, slot, state.chance)
  return { type: 'take', result } as const
}

function completeDraw(spread: typeof spreads[number]) {
  let state: Ritual = picking(spread.name)
  for (let i = 0; i < spread.slots.length; i++) {
    if (state.phase !== 'draw') throw new Error('过早进入翻牌')
    const event = take(state, fanCount - 1)
    const placing = transition(state, event)
    expect(placing.phase).toBe('placing')
    expect(transition(placing, event)).toBe(placing)
    expect(transition(placing, { type: 'reveal' })).toBe(placing)
    state = transition(placing, settle)
    expect(transition(state, event)).toBe(state)
  }
  if (state.phase !== 'reveal') throw new Error('未进入翻牌阶段')
  return state
}

describe('塔罗仪式的阶段与会话', () => {
  it('洗牌完成前不能抽牌或切牌。重复操作保留原牌堆和逆位设置', () => {
    const setup = start()
    const cut: Action = { type: 'cut', pile: [...deck.slice(7), ...deck.slice(0, 7)] }
    expect(transition(setup, cut)).toBe(setup)
    expect(transition(setup, begin)).toBe(setup)
    expect(transition(setup, { ...shuffled, pile: [] })).toBe(setup)
    expect(transition(setup, { ...shuffled, pile: Array(deck.length).fill(deck[0]) })).toBe(setup)
    expect(transition(setup, { ...shuffled, chance: 101 })).toBe(setup)
    const mixing = transition(setup, shuffled)
    for (const event of [cut, begin, shuffled]) expect(transition(mixing, event)).toBe(mixing)
    const ready = transition(mixing, settle)
    expect(transition(ready, cut)).toMatchObject({ phase: 'mixing', operation: '切牌', pile: cut.pile })
    const again = transition(ready, { ...shuffled, chance: 0 })
    expect(again).toMatchObject({ phase: 'mixing', chance: 100 })
  })

  it('切页后重放计时事件不会多抽牌，也不能提前翻开或选择扇面外的牌', () => {
    const state = picking('圣三角牌阵')
    expect(transition(state, take(state, fanCount))).toBe(state)
    expect(transition(state, { type: 'reveal' })).toBe(state)
    const event = take(state, 1)
    const stale = { ...event.result, remaining: event.result.remaining.slice().reverse() }
    expect(transition(state, { type: 'take', result: stale })).toBe(state)
    const working = transition(state, event)
    const resumed = transition(working, settle)
    expect(resumed).toMatchObject({ phase: 'draw', picks: [event.result.pick] })
    expect(transition(resumed, settle)).toBe(resumed)
    expect(transition(resumed, event)).toBe(resumed)
    expect(state.pile).toHaveLength(78)
    expect(state.picks).toHaveLength(0)
  })

  it('中途重新提问保留输入，显式重置清空草稿，旧计时器无法推进新的一轮', () => {
    const state = picking('维纳斯之爱')
    const inFlight = transition(state, take(state, 2))
    const restart = transition(inFlight, { type: 'restart' })
    expect(restart).toEqual(start(state.intention.question, '维纳斯之爱'))
    expect(transition(restart, settle)).toBe(restart)
    expect(transition(restart, { type: 'edit', patch: { spread: -1 } })).toBe(restart)
    expect(transition(restart, { type: 'reset' })).toEqual(start())
  })

  it('重试恢复同名问题，无输入时保留空白', () => {
    const state = completeDraw(spreads[0])
    for (const question of ['', '每日指引']) {
      const record = tarotRecord('每日指引', '每日指引', state.picks, question)
      expect(start(questionFor(record), record.spread).intention).toEqual({ question, spread: 0 })
    }
  })

  for (const spread of spreads) it(spread.name + '不放回抽牌、重复翻牌和一键翻牌', () => {
    const state: Revealing = completeDraw(spread)
    expect(matchesSpread(spread.name, state.picks)).toBe(true)
    expect(state.picks.every(pick => pick.reversed)).toBe(true)
    expect(transition(state, { type: 'reveal', index: spread.slots.length })).toBe(state)
    const first = { type: 'reveal', index: 0 } as const
    const partial = transition(state, first)
    expect(transition(partial, first)).toBe(partial)
    const completed = transition(partial, { type: 'reveal' })
    expect(completed).toMatchObject({ phase: 'complete', turned: spread.slots.map((_, index) => index) })
    expect(transition(completed, { type: 'reveal' })).toBe(completed)
    expect(transition(completed, { type: 'restart' })).toEqual(start(state.intention.question, spread.name))
  })
})
