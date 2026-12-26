import { describe, expect, it, vi } from 'vitest'
import { createCredentials } from '../src/main/credentials'
import { endpoint, parseKey, parseProvider } from '../src/main/provider'
import type { Provider } from '../src/shared/api'

const provider = { baseURL: 'https://service.example/v1', model: 'sample' }
const changed = 'https://service.example/new/v1'

function fixture(platform: NodeJS.Platform = 'win32') {
  let saved: { provider: Provider, secret?: string } = { provider: { baseURL: '', model: '' } }
  const db = {
    load: async () => saved,
    save: vi.fn(async (patch: typeof saved) => { saved = patch })
  }
  const keychain = {
    isEncryptionAvailable: vi.fn(() => true),
    getSelectedStorageBackend: vi.fn(() => 'basic_text'),
    encryptString: vi.fn((_key: string) => Buffer.from('opaque')),
    decryptString: vi.fn((_value: Buffer) => 'example-key')
  }
  return { db, keychain, credentials: createCredentials(db, keychain, platform) }
}

describe('服务地址和凭据', () => {
  it('只接受合法地址、模型和密钥，保留服务路径', () => {
    expect(endpoint('http://[::1]:7777/a/v1/')).toBe('http://[::1]:7777/a/v1/chat/completions')
    for (const url of ['http://localhost.example', 'https://u@host', 'https://host/#',
      'https://host/?key', 'https://host/\npath', 'https://host/' + 'a'.repeat(4096)]) {
      expect(() => endpoint(url)).toThrow()
    }
    for (const value of [null, {}, { ...provider, model: 'x'.repeat(513) }, { ...provider, model: ' ' }]) {
      expect(() => parseProvider(value)).toThrow()
    }
    for (const value of [null, {}, 'x\nnext', 'x'.repeat(8193)]) expect(() => parseKey(value)).toThrow()
    expect(parseProvider({ ...provider, model: ' sample ', apiKey: 'drop' })).toEqual(provider)
  })

  it('仅在同一规范化地址复用密钥，状态不包含密文或输入的其他字段', async () => {
    const { db, keychain, credentials } = fixture()
    const input = { ...provider, private: 'not-for-disk' }
    const status = await credentials.save(input, 'example-key')
    expect(status).toEqual({ ...provider, secure: true, hasKey: true })
    expect(JSON.stringify(await db.load())).not.toMatch(/example-key|not-for-disk/)
    await expect(credentials.keyFor(changed, '')).rejects.toThrow('更换服务地址')
    expect(keychain.decryptString).not.toHaveBeenCalled()
    expect(await credentials.keyFor(changed, 'new')).toBe('new')
    expect(await credentials.keyFor(provider.baseURL + '/chat/completions/', '')).toBe('example-key')
    keychain.decryptString.mockImplementationOnce(() => { throw new Error('private system error') })
    await expect(credentials.current()).rejects.toThrow('系统无法解密原密钥，请重新输入')
    expect(await credentials.clear()).toEqual({ baseURL: '', model: '', secure: true, hasKey: false })
    expect((await db.load()).secret).toBeUndefined()
    expect(await credentials.keyFor(changed, '')).toBe('')
  })

  it('加密失败或仅有明文后端时只保留会话密钥', async () => {
    for (const platform of ['linux', 'win32'] as const) {
      const { db, keychain, credentials } = fixture(platform)
      keychain.encryptString.mockImplementation(() => { throw new Error('unavailable') })
      expect(await credentials.save(provider, 'session-only')).toMatchObject({ secure: false, hasKey: true })
      expect(await credentials.current()).toEqual({ provider, key: 'session-only' })
      expect(await db.load()).toEqual({ provider, secret: undefined })
      if (platform === 'linux') expect(keychain.encryptString).not.toHaveBeenCalled()
      await expect(credentials.keyFor(changed, '')).rejects.toThrow('更换服务地址')
      await credentials.clear()
      expect(await credentials.keyFor(changed, '')).toBe('')
    }
  })

  it('保存、读取与清除顺序一致，写盘失败保留上一组接口和会话密钥', async () => {
    const { db, credentials } = fixture('linux')
    const save = credentials.save(provider, 'old')
    const snapshot = credentials.current()
    await credentials.flush()
    expect(await save).toMatchObject({ hasKey: true })
    expect(await snapshot).toEqual({ provider, key: 'old' })
    db.save.mockRejectedValueOnce(new Error('写入失败'))
    const change = credentials.save({ ...provider, baseURL: changed }, 'new')
    const afterFailure = credentials.current()
    await expect(change).rejects.toThrow('写入失败')
    expect(await afterFailure).toEqual({ provider, key: 'old' })
    await credentials.clear()
    expect(await credentials.status()).toMatchObject({ hasKey: false })
  })
})
