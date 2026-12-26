import { describe, expect, it } from 'vitest'
import { deck } from '../src/domain/data/tarot-deck'
import { spreads, type Toss } from '../src/domain/oracle'
import { birthRecord, coinRecord, tarotRecord } from '../src/domain/record'
import { assertHistory, assertReading } from '../src/domain/validation'

const birth = birthRecord({
  name: '', gender: '男', lunar: true, year: 2023, month: -2, day: 1, hour: 8, minute: 30
})
const coins = coinRecord('今天关注什么？', [[2, 2, 2], [2, 3, 3], [3, 3, 3], [2, 2, 3], [2, 3, 2], [3, 2, 2]])
const spread = spreads[1]
const tarot = tarotRecord('工作进展', spread.name, spread.slots.map((slot, i) => ({
  slot, card: deck[i], reversed: i % 2 === 0
})))

function reject(...invalid: unknown[]) {
  for (const value of invalid) expect(() => assertReading(value)).toThrow('无效的档案')
}

describe('历史记录的读写边界', () => {
  it('接受三类旧版快照，不改写原释义或截断旧的 AI 内容', () => {
    const history = JSON.parse(JSON.stringify([birth, coins, { ...tarot, ai: '星'.repeat(70_000) }]))
    history[0].data.notes[3][1] = '生成时的流年解读'
    history[1].data.original.meaning = '生成时的卦义'
    history[2].cards[0].card.advice = '生成时的牌义'
    expect(history[2]).not.toHaveProperty('question')
    const original = structuredClone(history)
    assertHistory(history)
    expect(history).toEqual(original)
    expect(() => assertHistory([])).not.toThrow()
  })

  it('拒绝重复 ID、空项和非法元数据', () => {
    expect(() => assertHistory({})).toThrow('档案')
    expect(() => assertHistory([birth, { ...coins, id: birth.id }])).toThrow('重复')
    expect(() => assertHistory(new Array(1))).toThrow('档案')
    reject(null, [], {}, { ...birth, id: ' ' }, { ...coins, title: null },
      { ...coins, time: Number.MAX_SAFE_INTEGER }, { ...tarot, favorite: 1 },
      { ...tarot, ai: {} }, { ...tarot, kind: '未知' })
  })

  it('拒绝畸形出生信息、缺失柱、五行占比错误和不完整的详批', () => {
    const { data } = birth
    const change = (patch: object) => ({ ...birth, data: { ...data, ...patch } })
    reject({ ...birth, birth: { ...birth.birth, hour: -1 } },
      change({ pillars: data.pillars.slice(1) }),
      change({ pillars: data.pillars.map(p => ({ ...p, hidden: null })) }),
      change({ distribution: data.distribution.map(row => ({ ...row, percent: 100 })) }),
      change({ useful: [] }), change({ luck: data.luck.slice(0, 2) }),
      change({ notes: [[], ...data.notes.slice(1)] }))
  })

  it('核对投掷、六爻和卦码的一致性', () => {
    const { data, tosses } = coins
    reject({ ...coins, tosses: [[2, 2, 4], ...tosses.slice(1)] },
      { ...coins, tosses: [[3, 3, 3], ...tosses.slice(1)] },
      { ...coins, data: { ...data, lines: [] } },
      { ...coins, data: { ...data, original: data.changed } },
      { ...coins, data: { ...data, changed: { ...data.changed, judgment: [] } } })
  })

  it('拒绝空牌阵、重复牌、乱序和缺损的牌面', () => {
    const [first, second, third] = tarot.cards
    const { card } = first
    const changeCard = (patch: object) => ({
      ...tarot, cards: [{ ...first, card: { ...card, ...patch } }, second, third]
    })
    reject({ ...tarot, question: 1 }, { ...tarot, spread: '未知牌阵' },
      { ...tarot, cards: [] }, { ...tarot, cards: [second, first, third] },
      { ...tarot, cards: [first, { ...second, card }, third] },
      { ...tarot, cards: [{ ...first, reversed: '否' }, second, third] },
      changeCard({ number: 22 }), changeCard({ meaningUpright: {} }),
      changeCard({ keywordsReversed: [] }), changeCard({ nameEn: null }))
  })

  it('全部 4096 种六爻结果和四个牌阵中的每张牌均能通过读档校验', () => {
    const outcomes: Toss[] = [[2, 2, 2], [2, 2, 3], [2, 3, 3], [3, 3, 3]]
    for (let i = 0; i < 4 ** 6; i++) {
      const tosses = Array.from({ length: 6 }, (_, j) => outcomes[(i >> (j * 2)) & 3])
      assertReading(coinRecord('测试', tosses))
    }
    for (const { name, slots } of spreads) {
      for (let i = 0; i < deck.length; i++) {
        const draws = slots.map((slot, j) => ({ slot, card: deck[(i + j) % deck.length], reversed: j % 2 === 1 }))
        assertReading(tarotRecord(name, name, draws, ''))
      }
    }
  })
})
