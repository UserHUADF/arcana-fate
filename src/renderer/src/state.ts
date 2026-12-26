import { create } from 'zustand'
import type { Reading } from '../../domain/record'
import { defaults, type AIStatus, type Preferences } from '../../shared/api'
import { mute, play } from './engine/audio'
import { createWrites, type Change } from './store/writes'

export const pages = ['八字排盘', '六爻起卦', '今日黄历', '仪式占卜', '78张牌典', '占卜档案', '设置'] as const
export type Page = typeof pages[number]
interface ReturnRoute { page: Page, record: Reading, wasSaved: boolean }

interface State extends Preferences {
  page: Page
  result: Reading | null
  returnRoute: ReturnRoute | null
  retry: Reading | null
  history: Reading[]
  ai: AIStatus
  notice: string
  storageError: string
  pendingWrites: number
  closing: boolean
  almanacDate: string
}

export const useApp = create<State>(() => ({
  ...defaults,
  page: '八字排盘',
  result: null,
  returnRoute: null,
  retry: null,
  history: [],
  ai: { baseURL: '', model: '', secure: false, hasKey: false },
  notice: '',
  storageError: '',
  pendingWrites: 0,
  closing: false,
  almanacDate: ''
}))

export const update = useApp.setState
export function go(page: Page, retry: Reading | null = null) {
  const current = useApp.getState()
  let returnRoute: ReturnRoute | null = null
  if (page === '设置') {
    returnRoute = current.result ? {
      page: current.page,
      record: current.result,
      wasSaved: current.history.some(item => item.id === current.result?.id)
    } : current.returnRoute
  }
  update({ page, result: null, retry, returnRoute, notice: '', almanacDate: '' })
}

export function returnToReading() {
  const { returnRoute, history } = useApp.getState()
  if (!returnRoute) return
  if (returnRoute.wasSaved && !history.some(item => item.id === returnRoute.record.id)) return
  update({ page: returnRoute.page, result: returnRoute.record, returnRoute: null, notice: '' })
}

export function readingSaved(history: Reading[], record: Reading) {
  return history.some(item => item.id === record.id && item.ai === record.ai)
}

export function saveResult(record: Reading) {
  return useApp.getState().history.some(item => item.id === record.id)
    ? patchReading(record.id, { ai: record.ai })
    : save(record)
}

let timer: number
export function notify(notice: string) {
  update({ notice })
  clearTimeout(timer)
  timer = window.setTimeout(() => update({ notice: '' }), 3600)
}

export function message(error: unknown) {
  return error instanceof Error
    ? error.message.replace(/^Error invoking remote method '[^']+': (Error: )?/, '') || '操作失败，请重试'
    : '操作失败，请重试'
}

let failures = 0

function writesFor(prefs: Preferences, history: Reading[]) {
  return createWrites({ prefs, history }, (snapshot, pendingWrites) => {
    if (snapshot.prefs.sound !== useApp.getState().sound) mute(!snapshot.prefs.sound)
    update({ ...snapshot.prefs, history: snapshot.history, pendingWrites })
  }, error => {
    failures++
    notify(message(error))
  })
}

let writes = writesFor(defaults, [])
export const flushWrites = () => writes.flush()

export async function flushForExit() {
  const before = failures
  update({ closing: true })
  await flushWrites()
  if (before === failures) return true
  update({ closing: false })
  notify('有更改未能保存，已暂停关闭。请检查磁盘空间或权限后重试。')
  return false
}

export async function init() {
  await flushWrites()
  try {
    const { prefs, history, ai } = await window.api.load()
    writes = writesFor(prefs, history)
    mute(!prefs.sound)
    update({ ...prefs, history, ai, storageError: '' })
  } catch (error) {
    update({ storageError: message(error), auto: false })
    notify('本地档案不可用，已暂停保存。')
  }
}

function submit(change: Change): Promise<boolean> {
  if (useApp.getState().storageError) {
    notify('本地档案不可用，本次更改未保存。')
    return Promise.resolve(false)
  }
  return writes.enqueue(change)
}

export function prefer(patch: Partial<Preferences>) {
  return submit({ kind: 'prefs', patch })
}

export function clearHistory() {
  return submit({ kind: 'history', edit: { action: 'clear' } })
}

export function mergeReadings(records: Reading[]) {
  return submit({ kind: 'history', edit: { action: 'merge', records } })
}

export function removeReading(id: string) {
  return submit({ kind: 'history', edit: { action: 'remove', id } })
}

export function patchReading(id: string, patch: Partial<Pick<Reading, 'favorite' | 'ai'>>) {
  return submit({ kind: 'history', edit: { action: 'change', id, patch } })
}

export function save(record: Reading) {
  return submit({ kind: 'history', edit: { action: 'save', record } })
}

export function showResult(result: Reading) {
  update({ result, retry: null })
  if (useApp.getState().auto) void save(result)
  play('complete')
}
