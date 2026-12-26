const maxResponseBytes = 8 * 1024 * 1024
const maxEventChars = 256 * 1024
const maxReplyChars = 64 * 1024

class ResponseLimitError extends Error {}

/** Enforce a limit on actual (possibly decompressed) bytes even without Content-Length. */
export async function* textChunks(body: ReadableStream<Uint8Array>, maxBytes: number) {
  const reader = body.getReader()
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let bytes = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > maxBytes) throw new ResponseLimitError('接口返回的数据过大，已停止接收')
      yield decoder.decode(value, { stream: true })
    }
    yield decoder.decode()
  } catch (error) {
    if (error instanceof ResponseLimitError) throw error
    throw new Error('无法读取接口响应，请检查网络和数据格式')
  } finally {
    await reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}

function parseEvents(fields: string[]) {
  try {
    return [JSON.parse(fields.join('\n'))]
  } catch {
    // Some compatible servers omit the empty line between complete JSON events.
    if (fields.length > 1) {
      try {
        return fields.map(value => JSON.parse(value))
      } catch { /* Fall through to the same sanitised error. */ }
    }
    // SyntaxError from JSON.parse can contain raw provider text.
    throw new Error('返回的数据不是有效的流式解读')
  }
}

export async function readStream(body: ReadableStream<Uint8Array>, send: (text: string) => void) {
  let pending = ''
  let replyChars = 0
  let finished = false
  let fields: string[] = []
  let eventChars = 0

  function consume(event: { error?: unknown, choices?: { delta?: { content?: unknown }, finish_reason?: unknown }[] }) {
    if (event?.error) throw new Error('服务中断解读，请检查模型权限和额度')
    const choice = event?.choices?.[0]
    const text = choice?.delta?.content
    if (typeof text === 'string' && text) {
      replyChars += text.length
      if (replyChars > maxReplyChars) throw new Error('解读内容过长，请缩短问题后重试')
      send(text)
    }
    if (choice?.finish_reason === 'length') throw new Error('模型达到输出上限，解读不完整')
    if (choice?.finish_reason === 'content_filter') throw new Error('服务未完成解读，请调整问题后重试')
    if (choice?.finish_reason) finished = true
  }

  function dispatch() {
    if (!fields.length) return
    for (const event of parseEvents(fields)) {
      consume(event)
      if (finished) break
    }
    eventChars = 0
    fields = []
  }

  function line(value: string) {
    if (!value) return dispatch()
    if (!value.startsWith('data:')) return
    eventChars += value.length
    if (eventChars > maxEventChars) throw new Error('流式数据片段过大，已停止接收')
    const field = value.slice(5).trim()
    if (field === '[DONE]') {
      dispatch()
      finished = true
    } else if (field) fields.push(field)
  }

  let trailingCR = false
  for await (const chunk of textChunks(body, maxResponseBytes)) {
    if (!chunk) continue
    const offset = trailingCR && chunk.startsWith('\n') ? 1 : 0
    trailingCR = chunk.endsWith('\r')
    const lines = chunk.slice(offset).split(/\r\n|[\r\n]/)
    for (let index = 0; index < lines.length - 1; index++) {
      line(pending + lines[index])
      pending = ''
      if (finished) break
    }
    if (finished) break
    pending += lines.at(-1)!
    if (pending.length > maxEventChars) throw new Error('流式数据片段过大，已停止接收')
  }
  if (!finished) {
    line(pending)
    dispatch()
  }
  if (!replyChars) throw new Error('未收到解读内容，请确认接口支持 Chat Completions 流式响应')
  if (!finished) throw new Error('连接提前中断，解读不完整')
}
