import { create } from 'zustand'
import { defaults, type AIStatus, type Preferences } from '../../shared/api'
import type { Reading } from './engine/record'
import { mute, play } from './engine/audio'

export const pages = ['八字排盘','六爻起卦','今日黄历','仪式占卜','78张牌典','占卜档案','设置'] as const
export type Page = typeof pages[number]
interface State extends Preferences {
  page:Page
  result:Reading | null
  retry:Reading | null
  history:Reading[]
  ai:AIStatus
  notice:string
}
export const useApp = create<State>(() => ({
  page:'八字排盘', ...defaults, result:null, retry:null, history:[], notice:'',
  ai:{baseURL:'',model:'',secure:false,hasKey:false}
}))
export const update = useApp.setState
export const go = (page:Page, retry:Reading|null=null) => update({page, result:null, retry})

let timer:number
export function notify(notice:string) {
  update({notice})
  clearTimeout(timer)
  timer=window.setTimeout(()=>update({notice:''}),3600)
}
export function message(e:unknown) {
  return e instanceof Error ? e.message.replace(/^Error invoking remote method '[^']+': (Error: )?/,'') : '操作失败，请重试'
}
export async function init() {
  try {
    const {prefs,history,ai}=await window.api.load()
    mute(!prefs.sound)
    update({...prefs,history,ai})
  } catch(e) { notify(message(e)) }
}
export function prefer(patch:Partial<Preferences>) {
  update(patch)
  const {theme,reverse,percent,sound,auto}=useApp.getState()
  if(patch.sound!==undefined) mute(!sound)
  void window.api.preferences({theme,reverse,percent,sound,auto}).catch(e=>notify(message(e)))
}
export async function replaceHistory(history:Reading[]) {
  const previous = useApp.getState().history
  update({history})
  try {
    await window.api.saveHistory(history)
    return true
  } catch(e) {
    if(useApp.getState().history===history) update({history:previous})
    notify(message(e))
    return false
  }
}
export function save(r:Reading) {
  const {history}=useApp.getState()
  const found=history.some(h=>h.id===r.id)
  return replaceHistory(found ? history.map(h=>h.id===r.id?r:h) : [r,...history])
}
export function showResult(result:Reading) {
  update({result,retry:null})
  play('complete')
  if(useApp.getState().auto) void save(result)
}
