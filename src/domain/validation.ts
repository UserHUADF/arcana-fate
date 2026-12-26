import { isBirth, phases } from './birth'
import { deck } from './data/tarot-deck'
import { cast, isToss, matchesSpread, spreads, type Draw } from './oracle'
import type { Reading } from './record'

type Fields = Record<string, unknown>

function check(condition: unknown, field: string): asserts condition {
  if (!condition) throw new Error('无效的档案（' + field + '）')
}

function object(value: unknown, field: string): asserts value is Fields {
  check(value !== null && typeof value === 'object' && !Array.isArray(value), field)
}

function list(value: unknown, length: number, field: string): asserts value is unknown[] {
  check(Array.isArray(value) && value.length === length, field)
}

function text(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function texts(value: unknown): value is string[] {
  if (!Array.isArray(value) || !value.length) return false
  for (const item of value) if (!text(item)) return false
  return true
}

function integer(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value)
}

function checkChart(record: Fields) {
  check(isBirth(record.birth), '出生信息')
  const data = record.data
  object(data, '命盘')
  check([data.solar, data.lunar, data.animal, data.sign, data.start].every(text), '历法与起运信息')
  list(data.pillars, 4, '四柱')
  const labels = ['年柱', '月柱', '日柱', '时柱']
  let visible = ''
  for (const [i, p] of data.pillars.entries()) {
    object(p, '柱')
    check(p.label === labels[i] && text(p.text) && p.text.length === 2 &&
      text(p.wx) && /^[木火土金水]{2}$/.test(p.wx) && texts(p.hidden) &&
      texts(p.minor) && text(p.god) && text(p.sound), labels[i])
    visible += p.wx
  }
  list(data.distribution, phases.length, '五行分布')
  for (const [i, row] of data.distribution.entries()) {
    object(row, '五行')
    const count = [...visible].filter(phase => phase === phases[i]).length
    check(row.element === phases[i] && row.count === count && row.percent === count * 12.5, '五行占比')
  }
  check(data.master === visible[4] && integer(data.support) && data.support >= 0 && data.support <= 9 &&
    (data.strength === '偏强' || data.strength === '偏弱' || data.strength === '中和'), '日主强弱')
  list(data.useful, 2, '喜用参考')
  for (const phase of data.useful) check(phases.some(p => p === phase), '喜用五行')
  list(data.luck, 8, '八步大运')
  for (const step of data.luck) {
    object(step, '大运')
    check(integer(step.age) && step.age >= 0 && integer(step.from) &&
      step.to === step.from + 9 && text(step.text), '大运年限')
  }
  list(data.notes, 4, '命盘详批')
  for (const note of data.notes) {
    list(note, 2, '详批段落')
    check(texts(note), '详批内容')
  }
}

function checkHexagram(record: Fields) {
  list(record.tosses, 6, '六次投掷')
  const tosses = Array.from(record.tosses, coins => {
    check(isToss(coins), '铜钱正反面')
    return coins
  })
  const data = record.data
  object(data, '六爻')
  list(data.lines, 6, '爻象')
  // 对照投掷结果核验卦码，保留当时的卦辞和白话解读。
  const expected = cast(tosses)
  for (const [i, row] of data.lines.entries()) {
    object(row, '爻')
    const line = expected.lines[i]
    check(row.value === line.value && row.label === line.label && row.moving === line.moving &&
      row.yang === line.yang && row.changed === line.changed, '第 ' + (i + 1) + ' 爻')
  }
  for (const key of ['original', 'changed'] as const) {
    const hexagram = data[key]
    const ref = expected[key]
    object(hexagram, '卦象')
    check(hexagram.code === ref.code && hexagram.upper === ref.upper && hexagram.lower === ref.lower &&
      [hexagram.name, hexagram.judgment, hexagram.image, hexagram.meaning, hexagram.fortune].every(text), '卦码或卦辞')
  }
}

const cardById = new Map(deck.map(card => [card.id, card]))

function checkDraw(pick: unknown): asserts pick is Draw {
  object(pick, '抽牌')
  check(text(pick.slot) && typeof pick.reversed === 'boolean', '牌位与方向')
  const card = pick.card
  object(card, '塔罗牌')
  const ref = text(card.id) && cardById.get(card.id)
  check(ref && card.code === ref.code && card.arcana === ref.arcana && card.suit === ref.suit &&
    card.number === ref.number && card.element === ref.element, '牌面编号')
  check(texts(card.keywordsUpright) && texts(card.keywordsReversed) &&
    [card.nameZh, card.nameEn, card.meaningUpright, card.meaningReversed,
      card.love, card.career, card.wealth, card.advice].every(text), '牌义')
}

function checkTarot(record: Fields) {
  check(record.question === undefined || typeof record.question === 'string', '塔罗提问')
  check(text(record.summary), '牌阵综述')
  const spread = spreads.find(s => s.name === record.spread)
  check(spread, '牌阵名称')
  list(record.cards, spread.slots.length, '牌阵张数')
  const cards = Array.from(record.cards, pick => {
    checkDraw(pick)
    return pick
  })
  check(matchesSpread(spread.name, cards), '牌位顺序或重复牌')
}

export function assertReading(value: unknown): asserts value is Reading {
  object(value, '记录')
  check(text(value.id) && text(value.title) && typeof value.favorite === 'boolean', '记录基本信息')
  check(integer(value.time) && Number.isFinite(new Date(value.time).getTime()), '记录时间')
  check(value.ai === undefined || typeof value.ai === 'string', 'AI 解读')
  switch (value.kind) {
    case '八字排盘': return checkChart(value)
    case '六爻起卦': return checkHexagram(value)
    case '塔罗占卜': return checkTarot(value)
    default: throw new Error('无效的档案（记录类型）')
  }
}

export function assertHistory(value: unknown): asserts value is Reading[] {
  check(Array.isArray(value), '记录列表')
  const ids = new Set<string>()
  for (const reading of value) {
    assertReading(reading)
    check(!ids.has(reading.id), '记录编号重复')
    ids.add(reading.id)
  }
}
