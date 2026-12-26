import { EventEmitter } from 'node:events'
import { expect, it, vi } from 'vitest'
import { ipcRenderer, type BrowserWindow } from 'electron'
import { register } from '../src/main/ipc'
import { defaults, type DesktopAPI } from '../src/shared/api'
import '../src/preload'

const spies = vi.hoisted(() => ({
  expose: vi.fn(), handle: vi.fn(), invoke: vi.fn(), load: vi.fn(), save: vi.fn(), flush: vi.fn()
}))
vi.mock('electron', async () => {
  const { EventEmitter } = await import('node:events')
  return {
    app: { getPath: () => 'test-only' },
    dialog: {},
    safeStorage: {
      isEncryptionAvailable: () => true,
      getSelectedStorageBackend: () => 'test',
      decryptString: () => 'local-fixture'
    },
    contextBridge: { exposeInMainWorld: spies.expose },
    ipcMain: { handle: spies.handle },
    ipcRenderer: Object.assign(new EventEmitter(), { invoke: spies.invoke })
  }
})
vi.mock('../src/main/storage', () => ({
  storage: () => ({ load: spies.load, save: spies.save, flush: spies.flush })
}))

function fixture() {
  spies.handle.mockClear()
  spies.load.mockResolvedValue({
    prefs: defaults, history: [],
    provider: { baseURL: 'https://service.example/v1', model: 'test' },
    secret: 'b3BhcXVl'
  })
  const web = Object.assign(new EventEmitter(), {
    mainFrame: {},
    isDestroyed: () => false,
    send: (channel: string, ...args: unknown[]) => ipcRenderer.emit(channel, { sender: web }, ...args)
  })
  const window = Object.assign(new EventEmitter(), { webContents: web, isDestroyed: () => false })
  const close = vi.fn()
  const services = register(() => window as unknown as BrowserWindow, vi.fn(), close)
  const commands = new Map(spies.handle.mock.calls.map(([name, handler]) => [name, handler]))
  const source = { sender: web, senderFrame: web.mainFrame }
  spies.invoke.mockImplementation(async (name, ...args) => commands.get(name)(source, ...args))
  const api = spies.expose.mock.calls[0][1] as DesktopAPI
  return { api, source, close, services, web }
}

it('预加载桥拒绝子框架和其他窗口，启动状态仅包含允许的字段', async () => {
  const { api, source, web } = fixture()
  expect(spies.expose).toHaveBeenCalledWith('api', api)
  expect(api).not.toHaveProperty('invoke')
  expect(await api.load()).toEqual({
    prefs: defaults, history: [],
    ai: { baseURL: 'https://service.example/v1', model: 'test', secure: true, hasKey: true }
  })
  await expect(api.preferences({ ...defaults, percent: 999 })).rejects.toThrow('无效的偏好设置')
  source.senderFrame = {}
  await expect(api.load()).rejects.toThrow('无效请求来源')
  source.senderFrame = web.mainFrame
  source.sender = { ...web } as typeof web
  await expect(api.load()).rejects.toThrow('无效请求来源')
})

it('解读带回原请求编号，监听器不接收 Electron 事件且可取消订阅', async () => {
  const { api, web, close, services } = fixture()
  const fetcher = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
    new Response('data: {"choices":[{"delta":{"content":"好"}}]}\n\ndata: [DONE]\n\n')
  )
  const token = vi.fn()
  const beforeClose = vi.fn()
  const offToken = api.onToken(token)
  const offClose = api.onBeforeClose(beforeClose)
  try {
    await api.interpret('【盘面】测试', 'request-1')
    expect(token).toHaveBeenCalledExactlyOnceWith('好', 'request-1')
    expect(web.listenerCount('did-start-navigation')).toBe(0)
    web.send('before-close')
    expect(beforeClose).toHaveBeenCalledExactlyOnceWith()
    await api.closeProgress('draining')
    await api.closeProgress('ready')
    expect(close.mock.calls).toEqual([['draining'], ['ready']])
    await services.flush()
    expect(spies.flush).toHaveBeenCalledOnce()
  } finally {
    fetcher.mockRestore()
    offToken()
    offClose()
  }
  web.send('token', '迟到', 'request-1')
  web.send('before-close')
  expect(token).toHaveBeenCalledOnce()
  expect(beforeClose).toHaveBeenCalledOnce()
})
