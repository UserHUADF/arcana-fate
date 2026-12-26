import type { Provider } from '../shared/api'

const localHosts = new Set(['localhost', '127.0.0.1', '[::1]'])
const invalidURL = '请输入 HTTPS 接口地址。本机服务也可用 http://localhost 或 127.0.0.1'

/** The canonical chat endpoint is also the identity to which a stored key is bound. */
export function endpoint(baseURL: string): string {
  if (typeof baseURL !== 'string' || baseURL.length > 4096 || !/^https?:\/\/[^/]/i.test(baseURL) ||
      /[\x00-\x20\x7f\s\\?#]/.test(baseURL)) {
    throw new Error(invalidURL)
  }
  const url = URL.parse(baseURL)
  if (!url || url.username || url.password ||
      (url.protocol !== 'https:' && !(url.protocol === 'http:' && localHosts.has(url.hostname)))) {
    throw new Error(invalidURL)
  }
  const base = url.pathname.replace(/\/+$/, '')
  url.pathname = base.endsWith('/chat/completions') ? base : base + '/chat/completions'
  return url.href
}

export function modelName(value: unknown): string {
  if (typeof value !== 'string' || value.length > 512 || /[\x00-\x1f\x7f]/.test(value)) return ''
  return value.trim()
}

export function parseProvider(value: unknown): Provider {
  if (!value || typeof value !== 'object' || !('baseURL' in value) || typeof value.baseURL !== 'string') {
    throw new Error(invalidURL)
  }
  const baseURL = value.baseURL.trim()
  endpoint(baseURL)
  const model = 'model' in value ? modelName(value.model) : ''
  if (!model) throw new Error('请填写有效的模型名称，长度不超过 512 个字符')
  return { baseURL, model }
}

export function parseKey(value: unknown): string {
  if (typeof value !== 'string' || value.length > 8192 || /[^\x20-\x7e]/.test(value)) {
    throw new Error('密钥格式无效，请检查是否含有换行或特殊字符')
  }
  return value.trim()
}
