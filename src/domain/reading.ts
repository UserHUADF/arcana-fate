import type { Reading } from './record'

/** 纪念卡与解读共用盘面摘要。称呼、收藏状态、旧的 AI 回复不属于盘面。 */
export function sections(r: Reading): string[][] {
  if (r.kind === '八字排盘') {
    const a = r.data
    return [
      ['四柱命盘', [r.birth.gender, a.solar, a.lunar, '属' + a.animal, a.sign].join('　'),
        a.pillars.map(p => p.label + ' ' + p.text).join('　')],
      ['五行与日主', a.distribution.map(d => d.element + ' ' + d.percent + '%').join('　'),
        a.pillars[2].text[0] + a.master + '日主' + a.strength + '，喜用参考 ' + a.useful.join('、') + '。'],
      ['八步大运', a.start, a.luck.map(d => d.age + '岁 ' + d.text).join('　')],
      ...a.notes
    ]
  }
  if (r.kind === '六爻起卦') {
    return [
      ['六爻 · 自下而上', r.data.lines.map(l => l.label + ' ' + l.value + (l.moving ? '动' : '')).join('　')],
      ...[r.data.original, r.data.changed].map((h, i) => [
        (i ? '变卦' : '本卦') + ' · ' + h.name + '　' + h.fortune,
        h.upper + '上' + h.lower + '下　' + h.judgment, h.image, h.meaning
      ])
    ]
  }
  return [
    [r.spread + ' · 牌阵综述', r.summary],
    ...r.cards.map(({ card, reversed, slot }) => [
      slot + ' · ' + card.nameZh + '　' + (reversed ? '逆位' : '正位'),
      reversed ? card.meaningReversed : card.meaningUpright, card.advice
    ])
  ]
}

export function readingText(r: Reading) {
  return [r.kind, ...sections(r).map(row => row.join(' '))].join('\n')
}

export function questionFor(r: Reading) {
  if (r.kind === '八字排盘') return ''
  if (r.kind === '六爻起卦') return r.title.trim()
  // 仅旧档通过标题猜测有无提问。新版允许用户恰好输入牌阵名。
  return (r.question ?? (r.title === r.spread ? '' : r.title)).trim()
}

export function promptFor(r: Reading) {
  const question = questionFor(r)
  return (question ? '【提问】' + question + '\n' : '') + '【盘面】\n' + readingText(r)
}

/** 档案本地检索独立于联网解读，避免将搜索字段发给 AI 服务。 */
export function searchable(r: Reading) {
  const date = new Date(r.time)
  const cards = r.kind === '塔罗占卜' ? r.cards.map(({ card }) => card.nameEn + ' ' + card.code) : []
  return [r.title, questionFor(r), readingText(r), ...cards, r.ai, date.toLocaleDateString('zh-CN')]
    .join(' ').toLowerCase()
}
