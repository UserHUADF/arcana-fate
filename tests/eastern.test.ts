import { afterEach, describe, expect, it, vi } from 'vitest'
import { almanac } from '../src/domain/calendar'
import { calendarWeek, firstDate, lastDate, localDate, moveDate } from '../src/domain/week'
import { alternateDate, changeBirth, hourBranch, initialBirth } from '../src/renderer/src/features/birth/model'
import { advanceCasting, emptyCasting } from '../src/renderer/src/features/coins/casting'
import { mute, play } from '../src/renderer/src/engine/audio'
import type { Toss } from '../src/domain/oracle'

describe('生辰与黄历联动', () => {
  it('午夜与 23 时都对应子时，全天的每个时辰覆盖两个小时', () => {
    const indices = Array.from({ length: 24 }, (_, hour) => hourBranch(hour))
    expect(indices[0]).toBe(0)
    expect(indices[23]).toBe(0)
    expect(indices[11]).toBe(6)
    for (let index = 0; index < 12; index++) expect(indices.filter(i => i === index)).toHaveLength(2)
  })

  it('闰月、短月与公农历转换的预览一致', () => {
    const leap = { ...initialBirth, lunar: true, year: 2023, month: -2 }
    expect(alternateDate(leap)).toBe('公历 2023-03-22')
    expect(changeBirth(leap, { year: 2024 }).month).toBe(2)
    expect(changeBirth(leap, { lunar: false }).month).toBe(2)
    const february = changeBirth({ ...initialBirth, year: 2024, day: 31 }, { month: 2 })
    expect(february.day).toBe(29)
    expect(changeBirth(february, { year: 2025 }).day).toBe(28)
    expect(alternateDate({ ...february, day: 10 })).toContain('甲辰年正月初一')
  })

  it('周历从周一到周日，在跨年、闰日和日期上限处正确切换', () => {
    expect(moveDate('2024-02-28', 1)).toBe('2024-02-29')
    expect(moveDate('2024-03-01', -1)).toBe('2024-02-29')
    const week = calendarWeek('2024-12-31')
    expect(week[0]).toMatchObject({ date: '2024-12-30', week: '一' })
    expect(week[6]).toMatchObject({ date: '2025-01-05', week: '日' })
    expect(calendarWeek('2024-02-10')[5].label).toBe('正月')
    for (const date of [firstDate, lastDate]) {
      expect(almanac(localDate(date)).solar).toBe(date)
      for (const item of calendarWeek(date)) {
        expect(item.disabled).toBe(item.date < firstDate || item.date > lastDate)
      }
    }
  })
})

describe('六爻流程', () => {
  const coins: Toss = [2, 2, 3]
  it('无问题不能开始，掷币中不能重复开始、改问或重复计数', () => {
    const start = { type: 'start', mode: 'single', coins } as const
    const empty = emptyCasting()
    expect(advanceCasting(empty, start)).toBe(empty)
    const active = advanceCasting(emptyCasting('问题'), start)
    expect(advanceCasting(active, start)).toBe(active)
    expect(advanceCasting(active, { type: 'question', text: '别的问题' })).toBe(active)
    const first = advanceCasting(active, { type: 'finish' })
    expect(first.values).toEqual([coins])
    expect(advanceCasting(first, { type: 'finish' })).toBe(first)
    const reset = advanceCasting(active, { type: 'reset' })
    expect(advanceCasting(reset, { type: 'finish' })).toEqual(emptyCasting('问题'))
  })
  it('从手动切换连续时新旧结果相接，始终在第六爻结束', () => {
    const initial = advanceCasting(emptyCasting('问题'), { type: 'start', mode: 'single', coins })
    const first = advanceCasting(initial, { type: 'finish' })
    const auto = { type: 'start', mode: 'auto', coins: [3, 3, 3] } as const
    let current = advanceCasting(first, { type: 'start', mode: auto.mode, coins: [...auto.coins] })
    for (let i = 0; i < 8; i++) current = advanceCasting(current, { type: 'finish', next: coins })
    expect(current.values).toEqual([coins, [3, 3, 3], coins, coins, coins, coins])
    expect(current.mode).toBeNull()
    expect(advanceCasting(current, { type: 'start', mode: 'single', coins })).toBe(current)
  })
})

afterEach(() => { vi.unstubAllGlobals() })
it('系统音频设备不可用时，所有交互仍可完成', () => {
  class Unavailable {
    constructor() { throw new Error('no device') }
  }
  vi.stubGlobal('window', { AudioContext: Unavailable })
  mute(false)
  for (const effect of ['complete', 'coin', 'turn', 'draw', 'shuffle'] as const) {
    expect(() => play(effect)).not.toThrow()
  }
  expect(() => mute(true)).not.toThrow()
  mute(false)
})
