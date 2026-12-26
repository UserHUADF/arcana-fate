import { chart, type Birth } from './calendar'
import { cast, matchesSpread, readingSummary, type Draw, type Toss } from './oracle'

type Result =
  | { kind: '八字排盘', birth: Birth, data: ReturnType<typeof chart> }
  | { kind: '六爻起卦', tosses: Toss[], data: ReturnType<typeof cast> }
  | { kind: '塔罗占卜', spread: string, cards: Draw[], summary: string, question?: string }

interface Entry {
  id: string
  time: number
  title: string
  favorite: boolean
  ai?: string
}

export type Reading = Result & Entry

export function parseAnswer(text: string) {
  const reply = text.trim().replace(/^\*\*(【(?:无法判断|结论)】)\*\*/, '$1')
  const content = reply.replace(/^【结论】\s*/, '')
  const unable = /^(?:【无法判断】|(?:本次|目前|暂时)?(?:无法|难以)判断)[，。：\s]*/
  if (unable.test(content)) {
    return { retry: true, conclusion: '', body: content.replace(unable, '') || '请补充关键信息后再试。' }
  }
  if (!content || /^(?:(?:两种(?:情况|结果)?|两者|两边)都有可能|可能会[，、\s]*也可能不会|看情况|不好说|很难说)/.test(content)) {
    return { retry: true, conclusion: '', body: '这次解读没有给出明确方向。请明确所问的对象和时间范围后再试。' }
  }
  if (reply.startsWith('【结论】')) {
    const conclusion = content.split(/\r?\n/, 1)[0].trimEnd()
    return { retry: false, conclusion, body: content.slice(conclusion.length).trim() }
  }
  return { retry: false, conclusion: '', body: reply }
}

function entry<T extends Result>(title: string, result: T): T & Entry {
  // 切断表单、牌堆和卦辞表的引用，确保后续操作不会改写历史盘面。
  if (!title.trim()) throw new Error('档案标题不能为空')
  return { id: crypto.randomUUID(), time: Date.now(), title, favorite: false, ...structuredClone(result) }
}

export function birthRecord(birth: Birth) {
  const data = chart(birth)
  return entry((birth.name.trim() || '无名氏') + ' · 四柱命盘', { kind: '八字排盘', birth, data })
}

export function coinRecord(title: string, tosses: Toss[]) {
  return entry(title, { kind: '六爻起卦', tosses, data: cast(tosses) })
}

export function tarotRecord(title: string, spread: string, cards: Draw[], question?: string) {
  if (!matchesSpread(spread, cards)) throw new Error('请按牌位完成抽牌，同一张牌不能重复出现')
  return entry(title, {
    kind: '塔罗占卜', spread, cards, summary: readingSummary(cards),
    ...(question === undefined ? {} : { question: question.trim() })
  })
}
