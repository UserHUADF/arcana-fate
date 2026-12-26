import { useState } from 'react'
import { ArrowLeft, Bookmark, BookmarkCheck, ChevronDown, RefreshCw, Sparkles, X } from 'lucide-react'
import { parseAnswer, type Reading } from '../../../../domain/record'
import { go, readingSaved, saveResult, useApp } from '../../state'
import { ExportButton } from '../../ui/ExportButton'
import { Chart } from '../birth/Chart'
import { HexResult } from '../coins/HexResult'
import TarotResult from '../tarot/TarotResult'
import { useInterpretation } from './useInterpretation'
import './result.css'

function Actions({ record }: { record: Reading }) {
  const saved = useApp(state => readingSaved(state.history, record))
  const stale = useApp(state => !saved && state.history.some(item => item.id === record.id))
  const pending = useApp(state => state.pendingWrites > 0)
  const blocked = useApp(state => !!state.storageError)
  const { busy, text, info, stop, interpret } = useInterpretation(record)
  const [expanded, setExpanded] = useState(true)
  const answer = parseAnswer(text)
  const retry = answer.retry && !busy
  const tarot = record.kind === '塔罗占卜'
  const privacy = record.kind === '八字排盘'
    ? '向已配置的接口发送出生信息和盘面，不包含称呼'
    : '向已配置的接口发送本次问题和盘面摘要'
  return <>
    <div className="result-actions">
      <button className="chip" disabled={saved || blocked} onClick={() => void saveResult(record)}>
        {saved ? <BookmarkCheck /> : <Bookmark />}{saved ? (pending ? '正在保存' : '已存入档案') : '保存到档案'}
      </button>
      <ExportButton record={record} />
      {busy ?
        <button className="chip" onClick={stop}><X />停止解读</button> :
        <button className="chip" onClick={() => { setExpanded(true); void interpret() }} title={privacy}>
          <Sparkles />{tarot ? 'AI 深度串牌解盘' : 'AI 深度解盘'}
        </button>}
    </div>
    {stale && !pending && <p className="danger" role="alert">最新解读尚未写入档案，可点击“保存到档案”重试。</p>}
    {info && <div role="status" className="result-message">{info}
      {info.includes('本地解读无需联网') && <button className="link" onClick={() => go('设置')}>打开设置</button>}
    </div>}
    {(text || busy) && <div className="answer panel">
      <button className="answer-toggle" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        <Sparkles /><h2>{retry ? '本次无法判断' : 'AI 解读'}</h2><ChevronDown />
      </button>
      {answer.conclusion && <p className="conclusion">{answer.conclusion}</p>}
      {expanded && <div className="answer-text">
        <p>{busy && (!text || answer.retry) ? '正在解读…' : answer.body}{busy && ' ▍'}</p>
        {retry && <div className="retry-reading">
          <button className="chip" onClick={() => go(record.kind === '塔罗占卜' ? '仪式占卜' : record.kind, record)}>
            <RefreshCw />{tarot ? '重新抽牌' : record.kind === '六爻起卦' ? '重新起卦' : '重新排盘'}
          </button>
          <small>{record.kind === '八字排盘' ? '核对出生信息后再试。' : '返回提问页，补充问题后再试。'}</small>
        </div>}
      </div>}
    </div>}
  </>
}

export default function Result({ record }: { record: Reading }) {
  const page = useApp(state => state.page)
  return <article className="page reading">
    <div className="result-heading">
      <button className="link" onClick={() => go(page)}><ArrowLeft />返回</button>
      <time dateTime={new Date(record.time).toISOString()}>{new Date(record.time).toLocaleString('zh-CN', { hour12: false })}</time>
    </div>
    <h1>{record.title}</h1>
    <Actions record={record} />
    {record.kind === '八字排盘' ? <Chart record={record} />
      : record.kind === '六爻起卦' ? <HexResult record={record} />
      : <TarotResult record={record} />}
  </article>
}
