import type { Reading } from '../domain/record'
import type { HistoryEdit } from '../domain/history'

export type CloseStage = 'draining' | 'failed' | 'ready'
export type Theme = 'night' | 'paper'
export interface Preferences {
  theme: Theme
  sound: boolean
  reverse: boolean
  percent: number
  auto: boolean
}
export const defaults: Preferences = { theme: 'night', sound: true, reverse: true, percent: 30, auto: true }

export interface Provider { baseURL: string, model: string }
export interface AIStatus extends Provider { secure: boolean, hasKey: boolean }

// IPC requests use these exact names and argument lists on both sides of the bridge.
export interface DesktopCommands {
  load(): Promise<{ prefs: Preferences, history: Reading[], ai: AIStatus }>
  preferences(prefs: Preferences): Promise<void>
  changeHistory(edit: HistoryEdit): Promise<void>
  exportBackup(): Promise<boolean>
  chooseBackup(): Promise<Reading[] | null>
  savePNG(png: Uint8Array): Promise<boolean>
  saveAI(provider: Provider, key: string): Promise<AIStatus>
  clearAI(): Promise<AIStatus>
  listModels(baseURL: string, key: string, requestId?: string): Promise<string[]>
  testAI(provider: Provider, key: string, requestId?: string): Promise<void>
  interpret(prompt: string, requestId: string): Promise<void>
  cancel(requestId: string): Promise<void>
  closeProgress(stage: CloseStage): Promise<void>
}

export interface DesktopAPI extends DesktopCommands {
  platform: NodeJS.Platform
  onToken(listener: (token: string, requestId: string) => void): () => void
  onBeforeClose(listener: () => void): () => void
}
declare global {
  interface Window { api: DesktopAPI }
}
