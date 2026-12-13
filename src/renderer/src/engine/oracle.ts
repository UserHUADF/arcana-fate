import { hexagrams } from '../data/iching-hexagrams'
import { deck, elements, type TarotCard } from '../data/tarot-deck'

export const spreads = [
  {name:'每日指引', slots:['核心启示'], tip:'适合问今天最值得留意什么。用一张牌找出一个行动重点。'},
  {name:'圣三角牌阵', slots:['过去','现在','未来'], tip:'适合梳理一件事的来龙去脉，看看它为什么走到今天，接下来可能怎样发展。'},
  {name:'二选一决策', slots:['现状','选项A过程','选项A结果','选项B过程','选项B结果'], tip:'适合在两条路之间做选择。先写明 A 和 B，再比较各自的过程与结果。'},
  {name:'维纳斯之爱', slots:['你的状态','对方状态','关系现状','阻碍挑战','未来走向'], tip:'适合了解一段感情。对照双方的状态，找出关系中的阻碍和下一步方向。'}
]

export function randomBelow(limit: number) {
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
export function cut(pile: TarotCard[]) {
  const pivot = 1 + randomBelow(pile.length - 1)
  return [...pile.slice(pivot), ...pile.slice(0, pivot)]
}
export type Draw = {card: TarotCard, reversed: boolean, slot: string}
export function draw(pile: TarotCard[], index: number, slot: string, percent: number) {
  const remaining = pile.slice()
  const [card] = remaining.splice(index,1)
  return {remaining, pick: {card, slot, reversed: randomBelow(100) < percent}}
}

export function readingSummary(cards: Draw[]) {
  const counts = elements.map(e => ({e, n: cards.filter(p => p.card.element === e).length})).filter(c => c.n)
  const leads = counts.filter(c => c.n === Math.max(...counts.map(x => x.n)))
  const messages = {火:'用行动检验意愿',水:'先辨认感受和关系需求',风:'用清楚的语言核实判断',土:'把想法落在时间与资源上'}
  const n = cards.filter(c => c.reversed).length
  const hint = n === 0 ? '可以从手头条件出发，选择一个具体行动。' :
    n * 2 >= cards.length ? '先梳理内在阻力，给调整留足时间。' : '把逆位所指的卡点纳入计划。'
  const words = cards.map(p => p.slot + '的「' + (p.reversed ? p.card.keywordsReversed : p.card.keywordsUpright)[0] + '」')
  let thread = words.join(' → ')
  if (cards[1]?.slot === '选项A过程') thread = '从' + words[0] + '出发，A 路线从' + words[1] + '走向' + words[2] + '，B 路线从' + words[3] + '走向' + words[4]
  return thread + '。' + counts.map(c => c.e + ' ' + c.n).join('、') + '，' +
    leads.map(c => messages[c.e]).join('，也要') + '。正位 ' + (cards.length - n) + ' 张，逆位 ' + n + ' 张。' + hint
}

export type Toss = [number, number, number]
export function toss(): Toss {
  return [2 + randomBelow(2), 2 + randomBelow(2), 2 + randomBelow(2)]
}
export function line([a,b,c]: Toss) {
  const value = a+b+c
  const moving = value === 6 || value === 9
  const yang = value % 2 === 1
  return {value, label: ['老阴','少阳','少阴','老阳'][value-6], moving, yang, changed: moving !== yang}
}
export function cast(tosses: Toss[]) {
  if (tosses.length !== 6) throw new Error('需要六爻')
  const lines = tosses.map(line)
  const lookup = (key: 'yang' | 'changed') => {
    const code = lines.map(l => Number(l[key])).join('')
    return hexagrams.find(h => h.code === code)!
  }
  return {lines, original:lookup('yang'), changed:lookup('changed')}
}
