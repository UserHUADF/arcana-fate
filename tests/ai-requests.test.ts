import { describe, expect, it, vi } from 'vitest'
import { type chat, type listModels, connectionTest } from '../src/main/ai'
import { createRequests, type RequestTarget } from '../src/main/requests'

const provider = { baseURL: 'https://service.example/v1', model: 'fixture' }
const configuration = { provider, key: 'example' }

function deferred<T>() {
  let resolve!: (result: T) => void
  const promise = new Promise<T>(accept => { resolve = accept })
  return { promise, resolve }
}

function fixture() {
  const listeners = new Set<() => void>()
  const target: RequestTarget = {
    send: vi.fn(),
    onClose(abort) {
      listeners.add(abort)
      return () => { listeners.delete(abort) }
    }
  }
  const credentials = {
    current: vi.fn(async () => configuration),
    keyFor: vi.fn(async () => configuration.key)
  }
  const network = {
    chat: vi.fn<typeof chat>().mockResolvedValue(undefined),
    listModels: vi.fn<typeof listModels>().mockResolvedValue(['fixture'])
  }
  return { requests: createRequests(credentials, network), target, listeners, credentials, network }
}

describe('请求生命周期', () => {
  it('模型探测和连接测试支持按编号立即取消，过时的取消不能误伤新请求', async () => {
    const { requests, target, network } = fixture()
    const probe = requests.models(target, provider.baseURL, '', 'probe')
    requests.cancel('probe')
    const test = requests.test(target, provider, '', 'test')
    requests.cancel('probe')
    await expect(probe).rejects.toThrow('已停止')
    await expect(test).resolves.toBeUndefined()
    expect(network.listModels).not.toHaveBeenCalled()
    expect(network.chat).toHaveBeenCalledTimes(1)
    const again = requests.test(target, provider, '', 'test2')
    requests.cancel('test2')
    await expect(again).rejects.toThrow('已停止')
    expect(network.chat).toHaveBeenCalledTimes(1)
    expect(() => requests.models(target, provider.baseURL, '', 'bad id')).toThrow('编号')
  })
  it('读取密钥前即占位，能立即取消，避免发出已停止的请求', async () => {
    const { requests, credentials, target, listeners, network } = fixture()
    const wait = deferred<typeof configuration>()
    credentials.current.mockReturnValueOnce(wait.promise)
    const reading = requests.interpret(target, '问题', 'first')
    await expect(requests.test(target, provider, '')).rejects.toThrow('已有请求')
    await expect(requests.interpret(target, '另一个问题', 'second')).rejects.toThrow('已有请求')
    requests.cancel('first')
    wait.resolve(configuration)
    await expect(reading).rejects.toThrow('已停止')
    expect(network.chat).not.toHaveBeenCalled()
    expect(listeners.size).toBe(0)
  })

  it('被取消的请求不能发送迟到片段、取消或释放后来启动的请求', async () => {
    const { requests, target, listeners, network } = fixture()
    const first = deferred<void>()
    const second = deferred<void>()
    network.chat.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
    const a = requests.interpret(target, '第一问', 'a')
    await Promise.resolve()
    const sendA = network.chat.mock.calls[0][3]
    requests.cancel('a')
    const b = requests.interpret(target, '第二问', 'b')
    await Promise.resolve()
    const sendB = network.chat.mock.calls[1][3]
    sendA('迟来的旧回答')
    sendB('新回答')
    first.resolve()
    await expect(a).rejects.toThrow('已停止')
    await expect(requests.interpret(target, '第三问', 'c')).rejects.toThrow('已有请求')
    requests.cancel('a')
    second.resolve()
    await expect(b).resolves.toBeUndefined()
    expect(target.send).toHaveBeenCalledExactlyOnceWith('新回答', 'b')
    expect(listeners.size).toBe(0)
  })

  it('窗口关闭或重新加载会中断解读和模型探测', async () => {
    const { requests, network, target, listeners } = fixture()
    const wait = deferred<void>()
    network.chat.mockReturnValueOnce(wait.promise)
    const reading = requests.interpret(target, '问题', 'id')
    await Promise.resolve()
    for (const close of listeners) close()
    const [, , , send, signal] = network.chat.mock.calls[0]
    expect(signal.aborted).toBe(true)
    send('不应显示')
    wait.resolve()
    await expect(reading).rejects.toThrow('已停止')
    expect(target.send).not.toHaveBeenCalled()
    const probe = requests.models(target, provider.baseURL, '')
    requests.abort()
    await expect(probe).rejects.toThrow('已停止')
    expect(network.listModels).not.toHaveBeenCalled()
    expect(listeners.size).toBe(0)
  })

  it('连接测试使用固定短句并隔离响应，非法输入不会触发网络', async () => {
    const { requests, target, network } = fixture()
    for (const [prompt, id] of [['', 'ok'], ['问题', ''], ['问题', 'x\ny'], ['x'.repeat(32769), 'id']]) {
      await expect(requests.interpret(target, prompt, id)).rejects.toThrow()
    }
    expect(() => requests.cancel('')).toThrow()
    await requests.test(target, provider, '')
    expect(network.chat).toHaveBeenCalledTimes(1)
    const [, , testPrompt, send] = network.chat.mock.calls[0]
    expect(testPrompt).toBe(connectionTest)
    send('连接正常')
    expect(target.send).not.toHaveBeenCalled()
  })
})
