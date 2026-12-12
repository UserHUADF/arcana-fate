import { chart, type Birth } from './calendar'
import { cast, readingSummary, type Draw, type Toss } from './oracle'

type Result =
  | { kind:'八字排盘', birth:Birth, data:ReturnType<typeof chart> }
  | { kind:'六爻起卦', tosses:Toss[], data:ReturnType<typeof cast> }
  | { kind:'塔罗占卜', spread:string, cards:Draw[], summary:string }

export type Reading = Result & {
  id:string
  time:number
  title:string
  favorite:boolean
  ai?:string
}
function entry(title:string, result:Result):Reading {
  return { id:crypto.randomUUID(), time:Date.now(), title, favorite:false, ...result }
}
export function birthRecord(birth:Birth) {
  return entry((birth.name.trim() || '无名氏') + ' · 四柱命盘',{kind:'八字排盘',birth,data:chart(birth)})
}
export function coinRecord(title:string,tosses:Toss[]) {
  return entry(title,{kind:'六爻起卦',tosses,data:cast(tosses)})
}
export function tarotRecord(title:string,spread:string,cards:Draw[]) {
  return entry(title,{kind:'塔罗占卜',spread,cards,summary:readingSummary(cards)})
}
