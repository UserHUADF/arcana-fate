import type { Reading } from '../renderer/src/engine/record'

export type Theme = 'night' | 'paper'
export interface Preferences {
  theme:Theme
  sound:boolean
  reverse:boolean
  percent:number
  auto:boolean
}
export const defaults:Preferences = {theme:'night', sound:true, reverse:true, percent:30, auto:true}
export interface Provider { baseURL:string, model:string }
export interface AIStatus extends Provider { secure:boolean, hasKey:boolean }
export interface DesktopAPI {
  platform: NodeJS.Platform
  load():Promise<{prefs:Preferences, history:Reading[], ai:AIStatus}>
  preferences(prefs:Preferences):Promise<void>
  saveHistory(history:Reading[]):Promise<void>
  savePNG(png:Uint8Array):Promise<boolean>
  saveAI(provider:Provider, key:string):Promise<AIStatus>
  clearAI():Promise<AIStatus>
  listModels(baseURL:string,key:string):Promise<string[]>
  testAI(provider:Provider, key:string):Promise<void>
  interpret(prompt:string):Promise<void>
  onToken(listener:(token:string)=>void):()=>void
  cancel():Promise<void>
}
declare global {
  interface Window { api: DesktopAPI }
}
