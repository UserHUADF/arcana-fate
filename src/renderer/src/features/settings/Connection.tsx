import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { KeyRound, LoaderCircle, Radar, Sparkles, Square } from 'lucide-react'
import { message, update, useApp } from '../../state'

type Operation = 'detect' | 'test' | 'save' | 'reset'
type Feedback = { tone: 'success' | 'warning' | 'error', text: string }
const busyLabel = {
  detect: '正在探测模型…',
  test: '正在测试流式连接…',
  save: '正在保存…',
  reset: '正在清除…'
}

export function Connection() {
  const ai = useApp(state => state.ai)
  const unavailable = useApp(state => Boolean(state.storageError))
  const [baseURL, setBaseURL] = useState(ai.baseURL)
  const [model, setModel] = useState(ai.model)
  const [models, setModels] = useState<string[]>([])
  // Never retain a key in a shared draft or the navigation state.
  const [key, setKey] = useState('')
  const [operation, setOperation] = useState<Operation | null>(null)
  const activeRequest = useRef<string | undefined>(undefined)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const busy = operation !== null
  const disabled = busy || unavailable
  const ready = Boolean(baseURL.trim() && model.trim())

  useEffect(() => {
    setBaseURL(ai.baseURL)
    setModel(ai.model)
    setKey('')
    setConfirmReset(false)
  }, [ai])

  // Invalidate the callback before sending cancellation. This also guards
  // against a response that was already en route when the page was closed.
  function cancelRequest() {
    const id = activeRequest.current
    activeRequest.current = undefined
    if (id) void window.api.cancel(id).catch(() => {})
  }

  useLayoutEffect(() => cancelRequest, [])

  function stop() {
    cancelRequest()
    setFeedback({ tone: 'warning', text: operation === 'detect' ? '已停止探测' : '已停止测试' })
    setOperation(null)
  }

  function manual() {
    setModels([])
    setFeedback(null)
    setConfirmReset(false)
  }

  async function configure(action: Operation) {
    if (disabled || activeRequest.current) return
    const provider = { baseURL: baseURL.trim(), model: model.trim() }
    const requestId = action === 'detect' || action === 'test' ? crypto.randomUUID() : undefined
    activeRequest.current = requestId
    setOperation(action)
    setFeedback(null)
    setConfirmReset(false)
    try {
      if (action === 'detect') {
        setModels([])
        const ids = await window.api.listModels(provider.baseURL, key.trim(), requestId)
        if (activeRequest.current !== requestId) return
        if (ids.length) {
          setModel(ids.includes(provider.model) ? provider.model : '')
          setModels(ids)
          setFeedback({ tone: 'success', text: '已找到 ' + ids.length + ' 个模型，请选择后保存。' })
        } else {
          setFeedback({ tone: 'warning', text: '未找到模型，请手动填写模型 ID。' })
        }
      } else if (action === 'test') {
        await window.api.testAI(provider, key.trim(), requestId)
        if (activeRequest.current !== requestId) return
        setFeedback({ tone: 'success', text: '连接成功，已收到流式响应' })
      } else {
        const next = action === 'save'
          ? await window.api.saveAI(provider, key.trim())
          : await window.api.clearAI()
        if (action === 'reset') setModels([])
        update({ ai: next })
        setFeedback({ tone: 'success', text: action === 'save' ? '配置已保存' : '接口与密钥已清除' })
      }
    } catch (error) {
      if (activeRequest.current === requestId) setFeedback({ tone: 'error', text: message(error) })
    } finally {
      if (activeRequest.current === requestId) {
        activeRequest.current = undefined
        setOperation(null)
      }
    }
  }

  return <div className="panel connection-panel">
    <div className="settings-heading">
      <Sparkles /><h2>AI 深度解盘</h2>
      <small>{ai.model ? '已配置' : '可选'}</small>
    </div>
    <p className="settings-hint">支持 OpenAI 兼容接口。探测只获取模型列表，测试连接会发送一句测试语。点击 AI 解读才会发送问题与盘面，生辰资料不含称呼。</p>
    <div className="connection-fields">
      <label>接口地址
        <input disabled={disabled} value={baseURL} spellCheck={false} autoComplete="off"
          placeholder="https://api.openai.com/v1" onChange={event => {
            setBaseURL(event.target.value)
            manual()
          }} />
      </label>
      <div>
        <label>API Key
          <input disabled={disabled} type="password" value={key} autoComplete="off"
            placeholder={ai.hasKey ? '已设置，留空保留原密钥' : '输入密钥，本机免密服务可留空'}
            aria-describedby="key-storage" onChange={event => {
              setKey(event.target.value)
              manual()
            }} />
        </label>
        <small id="key-storage" className={ai.secure ? '' : 'danger'}>
          <KeyRound />{ai.secure ? '密钥由系统加密保管' : '系统加密不可用，新密钥仅在本次会话有效'}
        </small>
      </div>
      <div>
        <div className="connection-model">
          <label htmlFor="connection-model">模型名称</label>
          {models.length > 0 && <button className="link" disabled={disabled} onClick={manual}>手动填写</button>}
        </div>
        <div className="connection-picker">
          {models.length ? <select id="connection-model" disabled={disabled} value={model}
            onChange={event => { setModel(event.target.value); setFeedback(null); setConfirmReset(false) }}>
            <option value="" disabled>请选择模型</option>
            {models.map(id => <option key={id} value={id}>{id}</option>)}
          </select> : <input id="connection-model" disabled={disabled} value={model}
            spellCheck={false} autoComplete="off" placeholder="填写服务商提供的模型 ID"
            onChange={event => { setModel(event.target.value); manual() }} />}
          <button className="secondary" disabled={disabled || !baseURL.trim()} onClick={() => configure('detect')}>
            <Radar />探测模型
          </button>
        </div>
      </div>
    </div>
    {operation === 'test' || operation === 'detect' ? <div className="settings-actions">
      <button className="secondary" onClick={stop}>
        <Square />{operation === 'detect' ? '停止探测' : '停止测试'}
      </button>
    </div> : confirmReset ? <div>
      <p className="settings-hint">将移除接口地址、模型与密钥，保留占卜档案。</p>
      <div className="settings-actions">
        <button className="secondary" onClick={() => setConfirmReset(false)}>取消</button>
        <button className="chip danger" onClick={() => configure('reset')}>确认清除</button>
      </div>
    </div> : <div className="settings-actions">
      <button className="primary" disabled={disabled || !ready} onClick={() => configure('save')}>保存配置</button>
      <button className="secondary" disabled={disabled || !ready} onClick={() => configure('test')}>测试连接</button>
      {(ai.baseURL || ai.hasKey) && <button className="link" disabled={disabled} onClick={() => {
        setFeedback(null)
        setConfirmReset(true)
      }}>清除配置</button>}
    </div>}
    <div className="connection-status" role="status" data-tone={feedback?.tone}>
      {operation ? <><LoaderCircle aria-hidden />{busyLabel[operation]}</> : feedback?.text}
    </div>
  </div>
}
