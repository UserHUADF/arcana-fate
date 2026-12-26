import type { CloseStage } from '../shared/api'

interface Shutdown {
  request(): void
  finish(): Promise<void>
  resume(): void
}

/** Closing has two queues, renderer first and disk second. The timeout is only
 * for a missing renderer, never a limit on how long writing may take. */
export function createCloseGuard({ request, finish, resume }: Shutdown) {
  let status: 'idle' | 'waiting' | 'draining' | 'finishing' = 'idle'
  let fallback: ReturnType<typeof setTimeout> | undefined

  function acknowledge(stage: CloseStage) {
    if (status === 'idle' || status === 'finishing') return
    clearTimeout(fallback)
    if (stage === 'draining') {
      status = 'draining'
    } else if (stage === 'failed') {
      status = 'idle'
      resume()
    } else if (stage === 'ready') {
      status = 'finishing'
      void finish()
    }
  }

  function start(unavailable: boolean) {
    if (status !== 'idle') return
    status = 'waiting'
    if (unavailable) return acknowledge('ready')
    fallback = setTimeout(() => acknowledge('ready'), 3500)
    request()
  }

  return {
    start, acknowledge,
    dispose: () => clearTimeout(fallback)
  }
}
