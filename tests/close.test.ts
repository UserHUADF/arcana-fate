import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createCloseGuard } from '../src/main/windowClose'

const makeGuard = () => {
  const operations = { request: vi.fn(), finish: vi.fn(async () => {}), resume: vi.fn() }
  const guard = createCloseGuard(operations)
  return { guard, ...operations }
}

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })

it('未启动的渲染进程不响应时，仍能正常关闭', () => {
  const { guard, request, finish } = makeGuard()
  guard.start(false)
  guard.start(false)
  expect(request).toHaveBeenCalledOnce()
  expect(finish).not.toHaveBeenCalled()
  vi.advanceTimersByTime(3500)
  guard.acknowledge('ready')
  expect(finish).toHaveBeenCalledOnce()
})

it('磁盘慢时等待全部排队命令，失败后恢复窗口并允许再次退出', () => {
  const { guard, request, resume, finish } = makeGuard()
  guard.acknowledge('ready')
  guard.start(false)
  guard.acknowledge('draining')
  vi.advanceTimersByTime(120_000)
  expect(finish).not.toHaveBeenCalled()
  guard.acknowledge('failed')
  expect(resume).toHaveBeenCalledOnce()
  guard.start(false)
  expect(request).toHaveBeenCalledTimes(2)
  guard.acknowledge('draining')
  guard.acknowledge('ready')
  guard.dispose()
  expect(finish).toHaveBeenCalledOnce()
  expect(vi.getTimerCount()).toBe(0)
})

it('渲染进程已经崩溃时直接等待主进程写入', () => {
  const { guard, request, finish } = makeGuard()
  guard.start(true)
  expect(request).not.toHaveBeenCalled()
  expect(finish).toHaveBeenCalledOnce()
})
