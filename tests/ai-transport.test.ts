import { afterEach, describe, expect, it, vi } from 'vitest'
import { readFile } from 'node:fs/promises'
import { chat, listModels, readStream } from '../src/main/ai'
import { assertPNG, savePNG } from '../src/main/export'

const provider = { baseURL: 'https://service.example/v1', model: 'sample' }
const event = (content: string) => 'data: ' + JSON.stringify({ choices: [{ delta: { content } }] })
const body = (text: string) => new Response(text).body!
afterEach(() => { vi.restoreAllMocks() })

describe('模型列表和流式解读', () => {
  it('支持跨行 SSE 数据、兼容接口连续 JSON 行以及单独回车分隔符', async () => {
    const send = vi.fn()
    await readStream(body(': 心跳\rdata: {"choices":\rdata: [{"delta":{"content":"甲"}}]}\r\r' +
      event('乙') + '\n' + event('丙') + '\ndata: [DONE]\n'), send)
    expect(send.mock.calls).toEqual([['甲'], ['乙'], ['丙']])
  })

  it('收到完成状态后不再读取迟到的内容，释放流锁', async () => {
    const send = vi.fn()
    const source = body(event('好') + '\n\ndata: {"choices":[{"finish_reason":"stop"}]}\n\n' + event('晚'))
    await readStream(source, send)
    expect(send).toHaveBeenCalledExactlyOnceWith('好')
    expect(source.locked).toBe(false)
  })

  it('输出被截断、超过限额或缺少分隔符时停止，不将半个回答当成完成', async () => {
    for (const reason of ['length', 'content_filter']) {
      const finish = 'data: ' + JSON.stringify({ choices: [{ finish_reason: reason }] })
      await expect(readStream(body(event('未结束') + '\n\n' + finish + '\n\ndata: [DONE]'), vi.fn())).rejects.toThrow()
    }
    const send = vi.fn()
    await expect(readStream(body(event('字'.repeat(65537)) + '\n\ndata: [DONE]'), send)).rejects.toThrow('内容过长')
    expect(send).not.toHaveBeenCalled()
    await expect(readStream(body('data: ' + 'x'.repeat(256 * 1024)), send)).rejects.toThrow('片段过大')
  })

  it('不向渲染层返回接口的敏感错误文本', async () => {
    const marker = 'sensitive-fixture'
    const fetcher = vi.spyOn(globalThis, 'fetch')
    fetcher.mockRejectedValueOnce(new Error(marker))
    await expect(listModels(provider.baseURL, marker)).rejects.toThrow('无法读取模型列表')
    const malformed = 'data: {' + marker + '}\n\n'
    await expect(readStream(body(malformed), vi.fn())).rejects.toThrow(/^返回的数据不是有效的流式解读$/)
    fetcher.mockResolvedValueOnce(new Response(JSON.stringify({ error: marker }), { status: 401 }))
    await expect(chat(provider, marker, '提问', vi.fn(), new AbortController().signal))
      .rejects.toThrow(/^接口返回 HTTP 401，请检查密钥、模型和接口地址$/)
  })

  it('模型列表按实际读取字节限流，跳过无效模型', async () => {
    const fetcher = vi.spyOn(globalThis, 'fetch')
    fetcher.mockResolvedValueOnce(new Response('x'.repeat(2 * 1024 * 1024 + 1)))
    await expect(listModels(provider.baseURL, '')).rejects.toThrow('过大')
    fetcher.mockResolvedValueOnce(Response.json({ data: [{ id: '  choice ' }, { id: 'x'.repeat(513) }, { id: 'x\ny' }] }))
    expect(await listModels(provider.baseURL, '')).toEqual(['choice'])
  })
})

describe('纪念图导出', () => {
  it('只接收边界完整且尺寸适当的 PNG，在文件选择前拒绝无效内容', async () => {
    const valid = await readFile('build/icon.png')
    expect(() => assertPNG(valid)).not.toThrow()
    const oversized = Buffer.from(valid)
    oversized.writeUInt32BE(100000, 16)
    const broken = Buffer.from(valid)
    broken.writeUInt32BE(0xffffffff, 33)
    const dialog = vi.fn(async () => undefined)
    for (const value of [valid.subarray(0, 8), valid.subarray(0, -1), oversized, broken]) {
      await expect(savePNG(value, dialog)).rejects.toThrow('PNG')
    }
    expect(dialog).not.toHaveBeenCalled()
    expect(await savePNG(valid, dialog)).toBe(false)
    await expect(savePNG(valid, async () => 'unexpected.txt')).rejects.toThrow('.png')
  })
})
