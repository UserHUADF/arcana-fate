import { afterEach, expect, it, vi } from 'vitest'
import { mute, play } from '../src/renderer/src/engine/audio'

afterEach(() => {
  mute(true)
  mute(false)
  vi.unstubAllGlobals()
})

it('没有音频设备或初始化失败时仍可完成解读', () => {
  vi.stubGlobal('window', {})
  expect(() => play('complete')).not.toThrow()
  window.AudioContext = class {
    constructor() { throw new Error('no device') }
  } as unknown as typeof AudioContext
  expect(() => play('coin')).not.toThrow()
})

it('设备失效后释放音频资源失败不会中断静音或后续重试', () => {
  const close = vi.fn(() => { throw new Error('device lost') })
  vi.stubGlobal('window', { AudioContext: class {
    state = 'running'
    close = close
    createOscillator() { throw new Error('device lost') }
  } })
  expect(() => play('complete')).not.toThrow()
  expect(close).toHaveBeenCalledOnce()
  mute(true)
  play('coin')
  expect(close).toHaveBeenCalledOnce()
  mute(false)
  play('draw')
  expect(close).toHaveBeenCalledTimes(2)
})
