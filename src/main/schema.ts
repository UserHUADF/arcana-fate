import type { Reading } from '../domain/record'
import { assertHistory, assertReading } from '../domain/validation'
import type { HistoryEdit } from '../domain/history'
import { defaults, type Preferences, type Provider } from '../shared/api'

// v1.0 和 v1.1 未标记文件版本。首次成功写入时才补上版本号。
export const schemaVersion = 1

export interface ArchiveData {
  schemaVersion: typeof schemaVersion
  prefs: Preferences
  history: Reading[]
  provider: Provider
  secret?: string
}

export function emptyArchive(): ArchiveData {
  return {
    schemaVersion,
    prefs: { ...defaults },
    history: [],
    provider: { baseURL: '', model: '' }
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function parsePreferences(value: unknown): Preferences {
  if (!isObject(value)) throw new Error('无效的偏好设置')
  const { theme, sound, reverse, percent, auto } = value
  if (
    (theme !== 'night' && theme !== 'paper') ||
    typeof sound !== 'boolean' || typeof reverse !== 'boolean' || typeof auto !== 'boolean' ||
    typeof percent !== 'number' || !Number.isInteger(percent) || percent < 0 || percent > 100
  ) throw new Error('无效的偏好设置')
  return { theme, sound, reverse, percent, auto }
}

function parseProvider(value: unknown): Provider {
  if (!isObject(value) || typeof value.baseURL !== 'string' || typeof value.model !== 'string') {
    throw new Error('无效的接口配置')
  }
  return { baseURL: value.baseURL, model: value.model }
}

export class UnsupportedSchemaError extends Error {}

export function parseHistoryEdit(value: unknown): HistoryEdit {
  if (isObject(value)) {
    if (value.action === 'clear') return { action: 'clear' }
    if (value.action === 'save') {
      assertReading(value.record)
      return { action: 'save', record: value.record }
    }
    if (value.action === 'merge') {
      assertHistory(value.records)
      return { action: 'merge', records: value.records }
    }
    const { id, patch } = value
    if (typeof id === 'string' && id.trim()) {
      if (value.action === 'remove') return { action: 'remove', id }
      if (value.action === 'change' && isObject(patch)) {
        const fields = Object.keys(patch)
        if (fields.length && fields.every(key => key === 'favorite'
          ? typeof patch.favorite === 'boolean'
          : key === 'ai' && typeof patch.ai === 'string' && patch.ai.length <= 65536)) {
          return { action: 'change', id, patch: { ...patch } }
        }
      }
    }
  }
  throw new Error('无效的档案操作')
}

export function parseArchive(value: unknown, trustedHistory?: Reading[]): ArchiveData {
  if (!isObject(value)) throw new Error('无效的档案文件')
  if (value.schemaVersion !== undefined && value.schemaVersion !== schemaVersion) {
    throw new UnsupportedSchemaError('当前应用不支持此档案版本')
  }
  const prefs = parsePreferences(value.prefs)
  const provider = parseProvider(value.provider)
  const { secret } = value
  let history: Reading[]
  if (trustedHistory && value.history === trustedHistory) {
    history = trustedHistory
  } else {
    assertHistory(value.history)
    history = value.history
  }
  const archive: ArchiveData = { schemaVersion, prefs, history, provider }
  if (secret !== undefined) {
    if (typeof secret !== 'string' || !secret || !provider.baseURL.trim() ||
        Buffer.from(secret, 'base64').toString('base64') !== secret) {
      throw new Error('无效的加密密钥')
    }
    archive.secret = secret
  }
  return archive
}
