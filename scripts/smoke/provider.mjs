import { createServer } from 'node:http'
import { once } from 'node:events'
import assert from 'node:assert/strict'

export const question = '我这周能不能按时完成项目？'
export const coinQuestion = '这周能不能完成手头的项目？'
export const key = 'local-fixture-only'

function event(content) {
  return 'data: ' + JSON.stringify({ choices: [{ delta: { content } }] }) + '\n\n'
}

export async function mockProvider() {
  const requests = []
  let probes = 0
  let probeStopped = false
  let hold = false
  let stopped = false
  const server = createServer(async (req, res) => {
    if (req.headers.authorization !== 'Bearer ' + key) return res.writeHead(403).end()
    if (req.method === 'GET' && req.url === '/v1/models') {
      probes++
      res.writeHead(200, { 'Content-Type': 'application/json' })
      if (probes === 1) {
        res.once('close', () => { probeStopped = true })
        res.write('{"data":[')
        return
      }
      return res.end(JSON.stringify({ data: [{ id: 'first' }, { id: 'fixture' }, { id: 'fixture' }] }))
    }
    if (req.method !== 'POST' || req.url !== '/v1/chat/completions') return res.writeHead(404).end()
    let body = ''
    for await (const part of req) body += part
    const { stream, messages, model } = JSON.parse(body)
    if (!stream || model !== 'fixture' || body.includes('离线访客')) return res.writeHead(400).end()
    requests.push(messages)
    res.writeHead(200, { 'Content-Type': 'text/event-stream' })
    if (hold) {
      hold = false
      // Keep this request open until the UI cancels it. An arbitrary timeout
      // here would let a slow test accidentally observe normal completion.
      res.once('close', () => { stopped = true })
      res.write(event('等待取消'))
      return
    }
    let parts = ['流式响应', '已验证']
    if (messages[1].content.includes(question)) parts = ['【无法', '判断】请补充项目的具体目标。']
    if (messages[1].content.includes('六爻起卦')) parts = ['【结论】本周能完成项目。', '\n结合本卦梳理下一步。']
    res.write(event(parts[0]))
    setTimeout(() => res.end(event(parts[1]) + 'data: [DONE]\n\n'), 250)
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return {
    url: 'http://127.0.0.1:' + server.address().port,
    requests,
    get probes() { return probes },
    get probeStopped() { return probeStopped },
    nextRequest: () => once(server, 'request', { signal: AbortSignal.timeout(10_000) }),
    get stopped() { return stopped },
    holdNext() { hold = true },
    close() {
      server.close()
      server.closeAllConnections()
    }
  }
}

export async function configureAI({ page, button, click, navigate, capture }, provider) {
  await navigate('设置')
  await capture('settings')
  await page.getByRole('switch', { name: '自动存入档案' }).click()
  const endpoint = page.getByPlaceholder('https://api.openai.com/v1')
  const keyInput = page.locator('input[type=password]')
  const manual = page.getByPlaceholder('填写服务商提供的模型 ID')
  await keyInput.fill('unsaved-test-key')
  await navigate('八字排盘')
  await navigate('设置')
  assert.equal(await keyInput.inputValue(), '')
  await endpoint.fill(provider.url + '/v1')
  await keyInput.fill(key)
  await manual.fill('unlisted')
  assert.equal(provider.probes, 0)
  await Promise.all([provider.nextRequest(), click('探测模型')])
  await click('停止探测')
  await page.getByText('已停止探测', { exact: true }).waitFor()
  await click('探测模型')
  const models = page.getByRole('combobox', { name: '模型名称' })
  await models.waitFor()
  assert.equal(await models.inputValue(), '')
  assert.ok(await button('保存配置').isDisabled())
  assert.ok(provider.probeStopped, '停止探测应中断模型列表的 HTTP 请求')
  assert.deepEqual(await models.locator('option').allTextContents(), ['请选择模型', 'first', 'fixture'])
  await models.selectOption('fixture')
  await capture('models')
  await click('手动填写')
  assert.equal(await manual.inputValue(), 'fixture')
  await click('探测模型')
  await models.waitFor()
  assert.equal(await models.inputValue(), 'fixture')
  await click('测试连接')
  await page.getByText(/连接成功/).waitFor()
  await click('保存配置')
  await page.getByText('配置已保存', { exact: true }).waitFor()
  await page.waitForFunction(() => document.querySelector('input[type=password]')?.value === '')
  assert.equal(await keyInput.inputValue(), '')
  await click('探测模型')
  await models.waitFor()
  assert.equal(provider.probes, 4)
  assert.equal(await models.inputValue(), 'fixture')
  await endpoint.fill(provider.url + '/different')
  assert.equal(await models.count(), 0)
  await click('探测模型')
  await page.getByText(/更换服务地址/).waitFor()
  assert.equal(provider.probes, 4)
}

export async function checkReadings({ page, button, click, navigate, rows, capture }, provider) {
  await navigate('占卜档案')
  const search = page.getByLabel('搜索档案')
  assert.equal(await search.inputValue(), '离线访客')
  await rows(1)
  await click('离线访客 · 四柱命盘')
  provider.holdNext()
  await click('AI 深度解盘')
  await page.getByText(/等待取消/).waitFor()
  await click('停止解读')
  await page.getByText('已停止解读', { exact: true }).waitFor()
  await click('AI 深度解盘')
  await page.getByText('流式响应已验证', { exact: true }).waitFor()
  assert.ok(provider.stopped, '停止解读应中断上一个 HTTP 流')
  assert.equal(await page.getByText(/等待取消/).count(), 0)
  await capture('ai')
  assert.equal(provider.requests.length, 3)
  for (const [system] of provider.requests) assert.doesNotMatch(system.content, /第一句必须/)
  await click('返回')
  assert.equal(await search.inputValue(), '离线访客')
  assert.equal(await button('八字排盘档案').getAttribute('aria-pressed'), 'true')
  await rows(1)
  await click('清空筛选')
  await rows(3)
  await click(question)
  await click('AI 深度串牌解盘')
  await page.getByText('本次无法判断', { exact: true }).waitFor()
  await page.getByText('请补充项目的具体目标。', { exact: true }).waitFor()
  await capture('retry')
  const [system, user] = provider.requests[3]
  assert.equal(system.role, 'system')
  assert.match(system.content, /第一句必须.*会不会.*对不对.*能否/)
  assert.match(system.content, /不套用二选一/)
  assert.match(system.content, /【无法判断】/)
  assert.ok(user.content.startsWith('【提问】' + question + '\n【盘面】'))
  await click('重新抽牌')
  assert.equal(await page.getByLabel('塔罗问题').inputValue(), question)
  assert.match(await page.locator('.spread[aria-pressed=true]').textContent(), /二选一决策/)
  assert.equal(provider.requests.length, 4)
  await navigate('占卜档案')
  await click(coinQuestion)
  await click('AI 深度解盘')
  await page.getByText('本周能完成项目。', { exact: true }).waitFor()
  await page.getByText('结合本卦梳理下一步。', { exact: true }).waitFor()
  await button('已存入档案').waitFor()
  await capture('answer')
  assert.equal(provider.requests.length, 5)
}
