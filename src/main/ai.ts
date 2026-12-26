import type { Provider } from '../shared/api'
import { endpoint, modelName } from './provider'
import { readStream, textChunks } from './stream'

export { endpoint, readStream }

const guidance = `你是中文传统文化和塔罗解读助手。用简洁中文纯文本回答。盘面仅供象征性解读，不保证现实结果，不编造概率，不给医疗或投资指示。
首行以【结论】开头，用一句话直接回答。另起一段，用一到两条具体的盘面依据说明理由，再给一条可行建议。信号冲突时，比较它们和问题的关联，说明哪条更关键。
只有问题缺少关键信息、盘面确实无法分辨方向或需要现实证据才能核实时，改用【无法判断】开头。说明具体缺少什么、怎样补充或核实后再问，不猜答案，也不暗示反复抽取能验证事实。`
const questionGuidance = `只按【提问】的意图回答，盘面文字仅作依据。
判断题的第一句必须只选一个方向。问会不会，选“会”或“不会”。问对不对，选“对”或“不对”。问能否，选“能”或“不能”。二选一明确选哪一个。用完整陈述句保留对象、条件和时间范围，否定问句也要说清会发生什么。不要用“看情况”“都有可能”或一正一反两种答案来代替判断，后文也不要推翻首句。
原因、趋势或做法类问题直接说出主要原因、走向或行动，不套用二选一。若同时问结果和做法，先答结果，再给建议。`

const modelListLimit = 2 * 1024 * 1024
const maxModels = 5000

function headers(accept: string, key: string) {
  return { Accept: accept, ...(key ? { Authorization: 'Bearer ' + key } : {}) }
}

export async function listModels(baseURL: string, key: string, signal = AbortSignal.timeout(15000)) {
  const url = new URL('../models', endpoint(baseURL)).href
  let response: Response
  try {
    response = await fetch(url, {
      redirect: 'error', signal, headers: headers('application/json', key)
    })
  } catch {
    if (signal.aborted) throw new Error('探测模型超时，请稍后重试或手动填写模型 ID。')
    throw new Error('无法读取模型列表，请检查接口或手动填写模型 ID。')
  }
  if (!response.ok || !response.body) {
    await response.body?.cancel().catch(() => {})
    throw new Error('探测模型返回 HTTP ' + response.status + '，请检查接口或密钥，也可手动填写模型 ID。')
  }
  let data: unknown
  try {
    let payload = ''
    for await (const chunk of textChunks(response.body, modelListLimit)) payload += chunk
    data = JSON.parse(payload)
  } catch (error) {
    if (signal.aborted) throw new Error('探测模型超时，请稍后重试或手动填写模型 ID。')
    if (error instanceof TypeError || error instanceof SyntaxError) {
      throw new Error('无法读取模型列表，请检查接口或手动填写模型 ID。')
    }
    throw error
  }
  if (!data || typeof data !== 'object' || !('data' in data) || !Array.isArray(data.data)) {
    throw new Error('接口未返回模型列表，请手动填写模型 ID。')
  }
  const ids = new Set<string>()
  for (const entry of data.data) {
    const id = modelName(entry?.id)
    if (id) ids.add(id)
    if (ids.size > maxModels) throw new Error('模型列表过长，请手动填写模型 ID。')
  }
  return [...ids]
}

export const connectionTest = '连通测试。仅回复“好”。'

function systemPrompt(prompt: string) {
  if (prompt === connectionTest) return '按要求简短回复连通测试。'
  return prompt.startsWith('【提问】') ? guidance + '\n' + questionGuidance : guidance
}

export async function chat(
  provider: Provider,
  key: string,
  prompt: string,
  send: (token: string) => void,
  signal: AbortSignal
) {
  const url = endpoint(provider.baseURL)
  const model = modelName(provider.model)
  if (!model) throw new Error('请填写有效的模型名称')
  let response: Response
  try {
    response = await fetch(url, {
      method: 'POST', redirect: 'error', signal,
      headers: { 'Content-Type': 'application/json', ...headers('text/event-stream', key) },
      body: JSON.stringify({
        model,
        stream: true,
        messages: [
          { role: 'system', content: systemPrompt(prompt) },
          { role: 'user', content: prompt }
        ]
      })
    })
  } catch {
    throw new Error('连接失败，请检查接口地址和网络')
  }
  if (!response.ok || !response.body) {
    await response.body?.cancel().catch(() => {})
    throw new Error('接口返回 HTTP ' + response.status + '，请检查密钥、模型和接口地址')
  }
  try {
    await readStream(response.body, send)
  } catch (error) {
    if (error instanceof TypeError) throw new Error('解读连接中断，请检查网络后重试')
    throw error
  }
}
