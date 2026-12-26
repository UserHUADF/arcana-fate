import { chat, connectionTest, listModels } from './ai'
import type { createCredentials } from './credentials'
import { parseProvider } from './provider'
import type { Provider } from '../shared/api'

export interface RequestTarget {
  onClose(abort: () => void): () => void
  send(token: string, requestId: string): void
}

interface ActiveRequest {
  id?: string
  controller: AbortController
  signal: AbortSignal
}

function checkId(id: string) {
  if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(id)) throw new Error('无效的请求编号')
}

type Credentials = Pick<ReturnType<typeof createCredentials>, 'keyFor' | 'current'>

export function createRequests(credentials: Credentials, network = { chat, listModels }) {
  let active: ActiveRequest | undefined

  async function run<T>(
    target: RequestTarget,
    timeout: number,
    id: string | undefined,
    execute: (signal: AbortSignal, send: (text: string) => void) => Promise<T>
  ): Promise<T> {
    if (active && !active.signal.aborted) throw new Error('已有请求在进行')
    const controller = new AbortController()
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(timeout)])
    // Reserve synchronously, before reading credentials or performing any other asynchronous work.
    const current = { id, controller, signal }
    active = current
    let unsubscribe: (() => void) | undefined
    try {
      unsubscribe = target.onClose(() => controller.abort())
      const result = await execute(signal, token => {
        if (id && active === current && !signal.aborted) target.send(token, id)
      })
      signal.throwIfAborted()
      return result
    } catch (error) {
      if (controller.signal.aborted) throw new Error('已停止解读')
      if (signal.aborted) throw new Error('请求超时，请检查网络后重试')
      throw error
    } finally {
      // A replacement request can start immediately after cancellation, before the old promise settles.
      if (active === current) active = undefined
      unsubscribe?.()
    }
  }

  return {
    async interpret(target: RequestTarget, prompt: string, id: string) {
      checkId(id)
      if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 32768) {
        throw new Error('解读内容为空或过长，请检查后重试')
      }
      return run(target, 120000, id, async (signal, send) => {
        const { provider, key } = await credentials.current()
        signal.throwIfAborted()
        return network.chat(provider, key, prompt, send, signal)
      })
    },
    test(target: RequestTarget, input: Provider, entered: string, id?: string) {
      if (id !== undefined) checkId(id)
      return run(target, 20000, id, async signal => {
        const provider = parseProvider(input)
        const key = await credentials.keyFor(provider.baseURL, entered)
        signal.throwIfAborted()
        return network.chat(provider, key, connectionTest, () => {}, signal)
      })
    },
    models(target: RequestTarget, baseURL: string, entered: string, id?: string) {
      if (id !== undefined) checkId(id)
      return run(target, 15000, id, async signal => {
        const key = await credentials.keyFor(baseURL, entered)
        signal.throwIfAborted()
        return network.listModels(baseURL, key, signal)
      })
    },
    cancel(id: string) {
      checkId(id)
      if (active?.id === id) active.controller.abort()
    },
    abort() {
      active?.controller.abort()
    }
  }
}
