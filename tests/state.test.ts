import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { coinRecord, type Reading } from '../src/domain/record'
import { defaults, type DesktopAPI } from '../src/shared/api'
import { mute } from '../src/renderer/src/engine/audio'
import {
  clearHistory, flushForExit, flushWrites, go, init, patchReading, prefer, readingSaved,
  removeReading, returnToReading, save, saveResult, showResult, update, useApp
} from '../src/renderer/src/state'

vi.mock('../src/renderer/src/engine/audio', () => ({ mute: vi.fn(), play: vi.fn() }))

const first = coinRecord('第一份', Array(6).fill([2, 2, 3]))
const second = coinRecord('第二份', Array(6).fill([3, 3, 2]))
const failure = new Error('未能写入档案')
const state = useApp.getState

function desktop(history: Reading[] = []) {
  const api = {
    load: vi.fn<DesktopAPI['load']>().mockResolvedValue({
      prefs: defaults, history, ai: { baseURL: '', model: '', secure: false, hasKey: false }
    }),
    changeHistory: vi.fn<DesktopAPI['changeHistory']>().mockResolvedValue(undefined),
    preferences: vi.fn<DesktopAPI['preferences']>().mockResolvedValue(undefined)
  }
  vi.stubGlobal('window', { api, setTimeout })
  return api
}

beforeEach(() => {
  vi.useFakeTimers()
  update(useApp.getInitialState())
})

afterEach(async () => {
  await flushWrites()
  vi.unstubAllGlobals()
  vi.useRealTimers()
  vi.clearAllMocks()
})

it('连续两次写入都失败时回到磁盘快照，允许之后重试', async () => {
  const api = desktop()
  await init()
  api.changeHistory.mockRejectedValueOnce(failure).mockRejectedValueOnce(failure)
  const saved = [save(first), save(second)]
  expect(state().history).toEqual([second, first])
  expect(state().pendingWrites).toBe(2)
  expect(await Promise.all(saved)).toEqual([false, false])
  expect(state().history).toEqual([])
  expect(state().pendingWrites).toBe(0)
  expect(state().notice).toBe(failure.message)
  expect(await save(second)).toBe(true)
  expect(api.changeHistory).toHaveBeenLastCalledWith({ action: 'save', record: second })
  expect(state().history).toEqual([second])
})

it('较早操作失败后按最新操作重算收藏和 AI 回复，不误删、复活或覆盖其他记录', async () => {
  const api = desktop([first, second])
  await init()
  api.changeHistory.mockRejectedValueOnce(failure)
  const operations = [
    removeReading(first.id),
    patchReading(second.id, { favorite: true }),
    patchReading(second.id, { ai: '新的解读' })
  ]
  go('设置')
  await flushWrites()
  expect(await Promise.all(operations)).toEqual([false, true, true])
  const expected = [first, { ...second, favorite: true, ai: '新的解读' }]
  expect(api.changeHistory).toHaveBeenLastCalledWith({ action: 'change', id: second.id, patch: { ai: '新的解读' } })
  expect(state().history).toEqual(expected)
  expect(state().page).toBe('设置')
  await removeReading(second.id)
  await patchReading(second.id, { ai: '迟到的解读' })
  expect(state().history).toEqual([first])
  api.changeHistory.mockRejectedValueOnce(failure)
  expect(await clearHistory()).toBe(false)
  expect(state().history).toEqual([first])
})

it('偏好保存失败同步回滚静音和自动保存，保留后续的主题操作', async () => {
  const api = desktop()
  await init()
  api.preferences.mockRejectedValueOnce(failure)
  const a = prefer({ sound: false, auto: false })
  const b = prefer({ theme: 'paper' })
  expect(mute).toHaveBeenLastCalledWith(true)
  expect(state()).toMatchObject({ sound: false, auto: false, theme: 'paper' })
  expect(await Promise.all([a, b])).toEqual([false, true])
  expect(mute).toHaveBeenLastCalledWith(false)
  expect(state()).toMatchObject({ ...defaults, theme: 'paper', pendingWrites: 0 })
  expect(api.preferences).toHaveBeenLastCalledWith({ ...defaults, theme: 'paper' })
})

it('快速拖动逆位概率时合并待写值，保留正在提交的请求和最后选择', async () => {
  const api = desktop()
  await init()
  let release!: () => void
  api.preferences.mockImplementationOnce(() => new Promise<void>(resolve => { release = resolve }))
  void prefer({ percent: 0 })
  await Promise.resolve()
  for (let percent = 1; percent <= 100; percent++) void prefer({ percent })
  expect(state()).toMatchObject({ percent: 100, pendingWrites: 2 })
  release()
  await flushWrites()
  expect(api.preferences.mock.calls).toEqual([
    [{ ...defaults, percent: 0 }],
    [{ ...defaults, percent: 100 }]
  ])
  expect(state()).toMatchObject({ percent: 100, pendingWrites: 0 })
})

it('离开结果后仍完成已排队的写入，关闭前会等待后续提交', async () => {
  const api = desktop()
  await init()
  let release!: () => void
  api.changeHistory.mockImplementationOnce(() => new Promise<void>(resolve => { release = resolve }))
  showResult(first)
  const done = flushWrites()
  await Promise.resolve()
  const next = prefer({ auto: false })
  go('今日黄历')
  showResult(second)
  expect(state().pendingWrites).toBe(2)
  expect(api.preferences).not.toHaveBeenCalled()
  release()
  await done
  expect(state().pendingWrites).toBe(0)
  expect(await next).toBe(true)
  expect(api.changeHistory).toHaveBeenCalledExactlyOnceWith({ action: 'save', record: first })
  expect(state().history).toEqual([first])
  expect(state().result).toEqual(second)
})

it('损坏档案的警告持续保留，自动和手动保存都不会覆盖原件', async () => {
  const api = desktop()
  api.load.mockRejectedValueOnce(new Error("Error invoking remote method 'load': Error: 档案读取失败"))
  await init()
  vi.advanceTimersByTime(5000)
  expect(state()).toMatchObject({ auto: false, notice: '', storageError: '档案读取失败' })
  showResult(first)
  expect(await save(first)).toBe(false)
  expect(await prefer({ auto: true })).toBe(false)
  expect(api.changeHistory).not.toHaveBeenCalled()
  expect(api.preferences).not.toHaveBeenCalled()
  expect(state().history).toEqual([])
  expect(state().result).toEqual(first)
})

it('旧记录的 AI 写入失败后可以重试，且不会覆盖收藏', async () => {
  const api = desktop([{ ...first, favorite: true }])
  await init()
  const result = { ...first, ai: '刚生成的解读' }
  api.changeHistory.mockRejectedValueOnce(failure)
  expect(await saveResult(result)).toBe(false)
  expect(readingSaved(state().history, result)).toBe(false)
  expect(await saveResult(result)).toBe(true)
  expect(readingSaved(state().history, result)).toBe(true)
  expect(state().history[0].favorite).toBe(true)
})

it('从设置返回到未保存的原始结果，不重新起卦或补存记录', async () => {
  const api = desktop()
  await init()
  await prefer({ auto: false })
  go('六爻起卦')
  showResult(first)
  go('设置')
  returnToReading()
  expect(state()).toMatchObject({ page: '六爻起卦', result: first })
  expect(api.changeHistory).not.toHaveBeenCalled()
  await save(first)
  go('设置')
  await clearHistory()
  returnToReading()
  expect(state().result).toBeNull()
})

it('退出时排队的写入失败会恢复操作状态并提示重试', async () => {
  const api = desktop()
  await init()
  api.changeHistory.mockRejectedValueOnce(failure)
  showResult(first)
  const result = flushForExit()
  expect(state().closing).toBe(true)
  expect(await result).toBe(false)
  expect(state().closing).toBe(false)
  expect(state().notice).toContain('暂停关闭')
  await save(first)
  expect(await flushForExit()).toBe(true)
})
