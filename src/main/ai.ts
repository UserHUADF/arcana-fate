import type { Provider } from '../shared/api'

const guidance = `你是中文传统文化和塔罗解读助手。用简洁中文纯文本回答。盘面仅供象征性解读，不保证现实结果，不编造概率，不给医疗或投资指示。
首行以【结论】开头，用一句话直接回答。另起一段，用一到两条具体的盘面依据说明理由，再给一条可行建议。信号冲突时，比较它们和问题的关联，说明哪条更关键。
只有问题缺少关键信息、盘面确实无法分辨方向或需要现实证据才能核实时，改用【无法判断】开头。说明具体缺少什么、怎样补充或核实后再问，不猜答案，也不暗示反复抽取能验证事实。`
const questionGuidance = `只按【提问】的意图回答，盘面文字仅作依据。
判断题的第一句必须只选一个方向。问会不会，选“会”或“不会”。问对不对，选“对”或“不对”。问能否，选“能”或“不能”。二选一明确选哪一个。用完整陈述句保留对象、条件和时间范围，否定问句也要说清会发生什么。不要用“看情况”“都有可能”或一正一反两种答案来代替判断，后文也不要推翻首句。
原因、趋势或做法类问题直接说出主要原因、走向或行动，不套用二选一。若同时问结果和做法，先答结果，再给建议。`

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

export async function listModels(baseURL:string,key:string) {
  const url=new URL('../models',endpoint(baseURL)).href
  const signal=AbortSignal.timeout(15000)
  let data
  try {
    const response=await fetch(url,{
      redirect:'error',signal,headers:{Accept:'application/json',...(key ? {Authorization:'Bearer '+key} : {})}
    })
    if(!response.ok) throw new Error('探测模型返回 HTTP '+response.status+'，请检查接口或密钥，也可手动填写模型 ID。')
    data=await response.json()
  } catch(e) {
    if(signal.aborted) throw new Error('探测模型超时，请稍后重试或手动填写模型 ID。')
    if(e instanceof TypeError || e instanceof SyntaxError) throw new Error('无法读取模型列表，请检查接口或手动填写模型 ID。')
    throw e
  }
  if(!Array.isArray(data?.data)) throw new Error('接口未返回模型列表，请手动填写模型 ID。')
  const ids=new Set<string>()
  for(const entry of data.data) {
    if(typeof entry?.id==='string' && entry.id.trim()) ids.add(entry.id.trim())
  }
  return [...ids]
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
          {role:'system',content:prompt.startsWith('【提问】') ? guidance+'\n'+questionGuidance :
            prompt.startsWith('【盘面】') ? guidance : '按要求简短回复连通测试。'},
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
