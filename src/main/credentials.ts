import type { AIStatus, Provider } from '../shared/api'
import { endpoint, parseKey, parseProvider } from './provider'

interface SavedConfiguration {
  provider: Provider
  secret?: string
}

interface DataStore {
  load(): Promise<SavedConfiguration>
  save(patch: SavedConfiguration): Promise<void>
}

interface Keychain {
  isEncryptionAvailable(): boolean
  getSelectedStorageBackend(): string
  encryptString(key: string): Buffer
  decryptString(secret: Buffer): string
}

/** Serialise access to the two parts of one configuration: disk and the optional in-memory key. */
export function createCredentials(db: DataStore, keychain: Keychain, platform = process.platform) {
  let sessionKey: { key: string, url: string } | undefined
  let pending = Promise.resolve()

  function run<T>(operation: () => Promise<T>): Promise<T> {
    const result = pending.then(operation)
    pending = result.then(() => {}, () => {})
    return result
  }

  function secure(): boolean {
    try {
      return keychain.isEncryptionAvailable() &&
        (platform !== 'linux' || keychain.getSelectedStorageBackend() !== 'basic_text')
    } catch {
      return false
    }
  }

  function statusOf({ provider, secret }: SavedConfiguration): AIStatus {
    return {
      baseURL: provider.baseURL, model: provider.model,
      secure: secure() && !sessionKey, hasKey: Boolean(secret || sessionKey)
    }
  }

  function resolveKey(saved: SavedConfiguration, baseURL: string, entered: string): string {
    const url = endpoint(baseURL)
    const key = parseKey(entered)
    if (key || (!saved.secret && !sessionKey)) return key
    if (url !== endpoint(saved.provider.baseURL) || (sessionKey && sessionKey.url !== url)) {
      throw new Error('更换服务地址时请重新输入密钥，或先清除原配置')
    }
    if (sessionKey) return sessionKey.key
    try {
      if (!secure()) throw new Error()
      return parseKey(keychain.decryptString(Buffer.from(saved.secret!, 'base64')))
    } catch {
      throw new Error('系统无法解密原密钥，请重新输入')
    }
  }

  async function persist(provider: Provider, key: string): Promise<AIStatus> {
    let secret: string | undefined
    if (key && secure()) {
      try {
        secret = keychain.encryptString(key).toString('base64')
      } catch {
        // Encryption can fail after a successful availability probe. Keep only a session key.
      }
    }
    const patch = { provider, secret }
    await db.save(patch)
    sessionKey = key && !secret ? { key, url: endpoint(provider.baseURL) } : undefined
    return statusOf(patch)
  }

  return {
    status: () => run(async () => statusOf(await db.load())),
    current: () => run(async () => {
      const saved = await db.load()
      const provider = parseProvider(saved.provider)
      return { provider, key: resolveKey(saved, provider.baseURL, '') }
    }),
    keyFor: (baseURL: string, entered: string) =>
      run(async () => resolveKey(await db.load(), baseURL, entered)),
    save: (input: Provider, entered: string) => run(async () => {
      const provider = parseProvider(input)
      const key = resolveKey(await db.load(), provider.baseURL, entered)
      return persist(provider, key)
    }),
    clear: () => run(() => persist({ baseURL: '', model: '' }, '')),
    async flush() {
      let previous: Promise<void>
      do {
        previous = pending
        await previous
      } while (previous !== pending)
    }
  }
}
