import type { Provider } from '../shared/api'

export function endpoint(baseURL:string) {
  const url = URL.parse(baseURL)
  if(!url || url.username || url.password || url.search || url.hash ||
      (url.protocol !== 'https:' && !(url.protocol==='http:' && ['localhost','127.0.0.1','[::1]'].includes(url.hostname)))) {
    throw new Error('请输入 HTTPS 接口地址。本机服务也可用 http://localhost 或 127.0.0.1')
  }
  url.pathname = url.pathname.replace(/\/+$/,'')
  if(!url.pathname.endsWith('/chat/completions')) url.pathname = url.pathname.replace(/\/$/,'')+'/chat/completions'
  return url.href
}

export async function readStream(body:ReadableStream<Uint8Array>,send:(token:string)=>void) {
  const decoder = new TextDecoder()
  const reader = body.getReader()
  let pending = '', gotText = false, finished = false
  try {
    for (;;) {
      const {done,value} = await reader.read()
      pending += decoder.decode(value,{stream:!done}) + (done?'\n':'')
      const lines = pending.split(/\r?\n/)
      pending = lines.pop()!
      for(const line of lines) {
        if(!line.startsWith('data:')) continue
        const payload = line.slice(5).trim()
        if(!payload) continue
        if(payload==='[DONE]') { finished = true; break }
        const data = JSON.parse(payload)
        if(data.error) throw new Error('服务中断解读，请检查模型权限和额度')
        const choice = data.choices?.[0]
        const text = choice?.delta?.content
        if(typeof text==='string' && text) { send(text); gotText=true }
        if(choice?.finish_reason) finished=true
      }
      if(done || finished) break
    }
  } finally {
    await reader.cancel().catch(()=>{})
  }
  if(!gotText) throw new Error('未收到解读内容，请确认接口支持 Chat Completions 流式响应')
  if(!finished) throw new Error('连接提前中断，解读不完整')
}

export async function chat(provider:Provider, key:string, prompt:string, send:(s:string)=>void, signal:AbortSignal) {
  const url = endpoint(provider.baseURL)
  if(!provider.model.trim()) throw new Error('请填写模型名称')
  let response:Response
  try {
    response = await fetch(url,{
      method:'POST', redirect:'error', signal,
      headers:{'Content-Type':'application/json',Accept:'text/event-stream',...(key ? {Authorization:'Bearer '+key} : {})},
      body:JSON.stringify({
        model:provider.model, stream:true, messages:[
          {role:'system',content:'你是中文传统文化和塔罗解读助手。仅依据给出的盘面与问题，解释象征之间的联系，区分事实与推想，给出温和可行的反思建议。不要预言确定结果，不给医疗或投资指示。用简洁中文纯文本分段。'},
          {role:'user',content:prompt}
        ]
      })
    })
  } catch {
    throw new Error('连接失败，请检查接口地址和网络')
  }
  if(!response.ok || !response.body) throw new Error('接口返回 HTTP '+response.status+'，请检查密钥、模型和接口地址')
  await readStream(response.body,send)
}
