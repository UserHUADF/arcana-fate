import { expect, it, vi } from 'vitest'
import { mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { endpoint, listModels, readStream } from '../src/main/ai'
import { storage } from '../src/main/storage'
import { defaults } from '../src/shared/api'

it('串行原子写入不丢失并发变更，重载时不残留临时文件', async()=>{
  const dir=await mkdtemp(join(tmpdir(),'arcana-unit-'))
  const file=join(dir,'arcana.json')
  const db=storage(file)
  const provider={baseURL:'http://localhost:7171/v1',model:'sample'}
  await Promise.all([db.save({prefs:{...defaults,auto:false}}),db.save({provider})])
  const data=await storage(file).load()
  expect(data.provider).toEqual(provider)
  expect(data.prefs.auto).toBe(false)
  expect(await readdir(dir)).toEqual(['arcana.json'])
})
it('损坏档案不会被默认值覆盖',async()=>{
  const file=join(await mkdtemp(join(tmpdir(),'arcana-unit-')),'arcana.json')
  await writeFile(file,'{')
  await expect(storage(file).save({history:[]})).rejects.toThrow('保护原文件')
  expect(await readFile(file,'utf8')).toBe('{')
})
it('接口地址只允许 https 或本机 http，识别完整与基础路径',()=>{
  for(const s of ['http://example.com','file:///tmp/a','https://a:b@a.net','https://example.com/?key=q','bad'])
    expect(()=>endpoint(s)).toThrow()
  expect(endpoint('http://localhost:8888/v1/')).toBe('http://localhost:8888/v1/chat/completions')
  expect(endpoint('https://service.example/v1/chat/completions')).toBe('https://service.example/v1/chat/completions')
})
it('探测模型保留接口前缀，去掉重复和空 ID，允许本地免密',async()=>{
  const fetcher=vi.spyOn(globalThis,'fetch')
  try {
    fetcher.mockResolvedValueOnce(Response.json({data:[{id:'first'},null,{id:' other '},{id:'first'},{id:' '},{}]}))
    expect(await listModels('https://service.example/proxy/v1/chat/completions/','test-key')).toEqual(['first','other'])
    expect(fetcher).toHaveBeenCalledWith('https://service.example/proxy/v1/models',expect.objectContaining({
      redirect:'error',headers:expect.objectContaining({Authorization:'Bearer test-key'})
    }))
    fetcher.mockResolvedValueOnce(Response.json({data:[]}))
    expect(await listModels('http://localhost:7171/v1/','')).toEqual([])
    const [url,options]=fetcher.mock.calls[1]
    expect(url).toBe('http://localhost:7171/v1/models')
    expect(options?.headers).not.toHaveProperty('Authorization')
    fetcher.mockResolvedValueOnce(new Response('',{status:401}))
    await expect(listModels('https://service.example/v1','')).rejects.toThrow('401')
    fetcher.mockResolvedValueOnce(Response.json({error:'invalid'}))
    await expect(listModels('https://service.example/v1','')).rejects.toThrow('手动填写')
    await expect(listModels('http://example.org/v1','')).rejects.toThrow('HTTPS')
    expect(fetcher).toHaveBeenCalledTimes(4)
  } finally {fetcher.mockRestore()}
})
function stream(text:string) {
  return new ReadableStream<Uint8Array>({start(controller) {
    const bytes=new TextEncoder().encode(text)
    for(let i=0;i<bytes.length;i+=2) controller.enqueue(bytes.slice(i,i+2))
    controller.close()
  }})
}
const event='data: {"choices":[{"delta":{"content":"星宿"}}]}\r\n\r\n'
it('SSE 在 UTF-8 字符中间分块、注释与结束符',async()=>{
  const tokens:string[]=[]
  await readStream(stream(': keepalive\n'+event+event+'data: [DONE]'),t=>tokens.push(t))
  expect(tokens).toEqual(['星宿','星宿'])
})
it('SSE 空流、服务错误及提前断开均提示错误',async()=>{
  for(const body of ['data: [DONE]', 'data: {"error":"invalid"}',event])
    await expect(readStream(stream(body),()=>{})).rejects.toThrow()
})
