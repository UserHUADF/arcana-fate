import { afterEach, expect, it } from 'vitest'
import { birthRecord, coinRecord, tarotRecord } from '../src/domain/record'
import { deck } from '../src/domain/data/tarot-deck'
import { filterArchive, noFilters, preview, timestamp } from '../src/renderer/src/features/archive/filters'
import { resetFilters, useFilters } from '../src/renderer/src/features/archive/selection'

const chart = birthRecord({
  name: '云客', lunar: false, gender: '女', year: 2000, month: 1, day: 1, hour: 12, minute: 0
})
const coins = coinRecord('如何确定下一步？', Array(6).fill([3, 3, 3]))
const cards = {
  ...tarotRecord('如何把握机会？', '每日指引', [{ card: deck[0], slot: '核心启示', reversed: true }]),
  favorite: true, ai: '从小事开始练习。', time: new Date(2020, 3, 5, 0, 3).getTime()
}
const history = [cards, coins, chart]

afterEach(resetFilters)

it('支持多关键词及全半角、英文、日期与 AI 文本检索', () => {
  expect(timestamp(cards)).toBe('2020-04-05 00:03')
  for (const query of ['fOoL　练习', 'Ｍ００  机会', '2020-04-05 逆', '每日指引 愚者']) {
    expect(filterArchive(history, { ...noFilters, query })).toEqual([cards])
  }
  expect(filterArchive(history, { ...noFilters, query: '云客 戊午' })).toEqual([chart])
  expect(filterArchive(history, { ...noFilters, query: '乾为天 坤为地' })).toEqual([coins])
  expect(filterArchive(history, { ...noFilters, query: '  ' })).toEqual(history)
})

it('类型、收藏、关键词同时生效，保留原顺序', () => {
  const selected = { ...noFilters, query: '如何' }
  expect(filterArchive(history, selected)).toEqual([cards, coins])
  expect(filterArchive(history, { ...selected, favorite: true })).toEqual([cards])
  expect(filterArchive(history, { ...selected, kind: '六爻起卦' })).toEqual([coins])
  expect(filterArchive(history, { ...selected, kind: '六爻起卦', favorite: true })).toEqual([])
  expect(filterArchive(history, { ...selected, kind: '八字排盘' })).toEqual([])
})

it('同一份档案的解读更新后，搜索不再匹配旧文本', () => {
  const filters = { ...noFilters, query: '练习' }
  expect(filterArchive([cards], filters)).toEqual([cards])
  const next = { ...cards, ai: '记下本周计划。' }
  expect(filterArchive([next], filters)).toEqual([])
  expect(filterArchive([next], { ...filters, query: '本周计划' })).toEqual([next])
})

it('摘要展示原盘信息，正确区分动爻与静卦、塔罗逆位', () => {
  expect(preview(chart)).toContain('己卯 丙子 戊午 戊午')
  expect(preview(coins)).toBe('乾为天 → 坤为地 · 6 个动爻')
  expect(preview(coinRecord('静卦', Array(6).fill([2, 2, 3])))).toBe('乾为天 · 六爻皆静')
  expect(preview(cards)).toBe('每日指引 · 愚者（逆）')
  expect(preview({ ...cards, title: cards.spread })).toBe('愚者（逆）')
})

it('在当前会话记住筛选，清空后不残留搜索词', () => {
  useFilters.setState({ query: '云客', kind: '八字排盘', favorite: true })
  useFilters.setState({ favorite: false })
  expect(filterArchive(history, useFilters.getState())).toEqual([chart])
  resetFilters()
  expect(useFilters.getState()).toEqual(noFilters)
  expect(filterArchive(history, useFilters.getState())).toEqual(history)
})
