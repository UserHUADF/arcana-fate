import { hexagrams } from './data/iching-hexagrams'
import { deck, elements, type TarotCard } from './data/tarot-deck'

export const spreads = [
  { name: '每日指引', slots: ['核心启示'], tip: '适合问今天最值得留意什么。用一张牌找出一个行动重点。' },
  { name: '圣三角牌阵', slots: ['过去', '现在', '未来'], tip: '适合梳理一件事的来龙去脉，看看它为什么走到今天，接下来可能怎样发展。' },
  { name: '二选一决策', slots: ['现状', '选项A过程', '选项A结果', '选项B过程', '选项B结果'], tip: '适合在两条路之间做选择。先写明 A 和 B，再比较各自的过程与结果。' },
  { name: '维纳斯之爱', slots: ['你的状态', '对方状态', '关系现状', '阻碍挑战', '未来走向'], tip: '适合了解一段感情。对照双方的状态，找出关系中的阻碍和下一步方向。' }
]

export function randomBelow(limit: number) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 2 ** 32) {
    throw new RangeError('随机数上限必须是 1 到 2³² 之间的整数')
  }
  // 舍弃不能按 limit 等分的尾段，避免取模偏差。
  const n = new Uint32Array(1)
  const max = 2 ** 32 - (2 ** 32 % limit)
  do { crypto.getRandomValues(n) } while (n[0] >= max)
  return n[0] % limit
}

export function shuffle() {
  const pile = deck.slice()
  for (let i = pile.length - 1; i > 0; i--) {
    const j = randomBelow(i + 1)
    ;[pile[i], pile[j]] = [pile[j], pile[i]]
  }
  return pile
}

export function cut(pile: readonly TarotCard[]) {
  if (pile.length < 2) throw new RangeError('至少需要两张牌才能切牌')
  const pivot = 1 + randomBelow(pile.length - 1)
  return [...pile.slice(pivot), ...pile.slice(0, pivot)]
}

export type Draw = { card: TarotCard, reversed: boolean, slot: string }

export function draw(pile: readonly TarotCard[], index: number, slot: string, percent: number) {
  if (!Number.isInteger(index) || index < 0 || index >= pile.length || !pile[index]) {
    throw new RangeError('所选牌已不在牌堆中')
  }
  if (!Number.isInteger(percent) || percent < 0 || percent > 100) {
    throw new RangeError('逆位概率必须是 0 到 100 之间的整数')
  }
  if (!slot.trim()) throw new Error('请选择有效牌位')
  const remaining = pile.slice()
  const [card] = remaining.splice(index, 1)
  return { remaining, pick: { card, slot, reversed: randomBelow(100) < percent } }
}

export function matchesSpread(name: string, cards: readonly Draw[]) {
  const spread = spreads.find(s => s.name === name)
  return !!spread && cards.length === spread.slots.length &&
    spread.slots.every((slot, index) => cards[index]?.slot === slot) &&
    new Set(cards.map(pick => pick.card.id)).size === cards.length
}

export function readingSummary(cards: readonly Draw[]) {
  if (!cards.length) throw new Error('请先完成抽牌')
  const counts = elements.map(e => ({ e, n: cards.filter(p => p.card.element === e).length })).filter(c => c.n)
  const maxCount = Math.max(...counts.map(x => x.n))
  const leads = counts.filter(c => c.n === maxCount)
  const messages = { 火: '用行动检验意愿', 水: '先辨认感受和关系需求', 风: '用清楚的语言核实判断', 土: '把想法落在时间与资源上' }
  const n = cards.filter(c => c.reversed).length
  const hint = n === 0 ? '可以从手头条件出发，选择一个具体行动。' :
    n * 2 >= cards.length ? '先梳理内在阻力，给调整留足时间。' : '把逆位所指的卡点纳入计划。'
  const words = cards.map(p => p.slot + '的「' + (p.reversed ? p.card.keywordsReversed : p.card.keywordsUpright)[0] + '」')
  let thread = words.join(' → ')
  if (cards.length === 5 && cards[1].slot === '选项A过程') {
    thread = '从' + words[0] + '出发，A 路线从' + words[1] + '走向' + words[2] + '，B 路线从' + words[3] + '走向' + words[4]
  }
  return thread + '。' + counts.map(c => c.e + ' ' + c.n).join('、') + '，' +
    leads.map(c => messages[c.e]).join('，也要') + '。正位 ' + (cards.length - n) + ' 张，逆位 ' + n + ' 张。' + hint
}

export type Toss = [number, number, number]

export function toss(): Toss {
  return [2 + randomBelow(2), 2 + randomBelow(2), 2 + randomBelow(2)]
}

export function isToss(value: unknown): value is Toss {
  return Array.isArray(value) && value.length === 3 &&
    [0, 1, 2].every(i => value[i] === 2 || value[i] === 3)
}

export function line(coins: Toss) {
  if (!isToss(coins)) throw new Error('每爻需有三枚铜钱，字面计 2，背面计 3')
  const [a, b, c] = coins
  const value = a + b + c
  const moving = value === 6 || value === 9
  const yang = value % 2 === 1
  return { value, label: ['老阴', '少阳', '少阴', '老阳'][value - 6], moving, yang, changed: moving !== yang }
}

export function cast(tosses: readonly Toss[]) {
  if (tosses.length !== 6) throw new Error('需要六爻')
  const lines = Array.from(tosses, line)
  const lookup = (key: 'yang' | 'changed') => {
    const code = lines.map(l => Number(l[key])).join('')
    const hexagram = hexagrams.find(h => h.code === code)
    if (!hexagram) throw new Error('未找到对应卦象')
    return hexagram
  }
  return { lines, original: lookup('yang'), changed: lookup('changed') }
}
