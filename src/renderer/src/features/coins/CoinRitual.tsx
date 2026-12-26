import { useEffect } from 'react'
import { Coins, RotateCcw } from 'lucide-react'
import { useReducedMotion } from '../../app/motion'
import { toss, type Toss } from '../../../../domain/oracle'
import { coinRecord } from '../../../../domain/record'
import { createDraft } from '../../app/draft'
import { play } from '../../engine/audio'
import { showResult, useApp } from '../../state'
import { PageTitle } from '../../ui/Controls'
import { advanceCasting, emptyCasting, type CastingAction } from './casting'
import { Coin, Lines } from './Figures'
import './coins.css'

const samples = ['近期事业如何发展？', '如何改善这段关系？', '眼前的选择该如何权衡？']
const initial: Toss = [2, 3, 2]
const useCasting = createDraft(emptyCasting(), state =>
  state.values.length === 6 ? emptyCasting(state.question) : state)

export default function CoinRitual() {
  const retry = useApp.getState().retry
  const [state, setState] = useCasting(retry?.kind === '六爻起卦' ? emptyCasting(retry.title) : undefined)
  const { question, mode, current, values } = state
  const reduced = useReducedMotion()
  const closing = useApp(state => state.closing)
  const locked = !!mode || values.length > 0
  const coins = current ?? values.at(-1) ?? initial

  function dispatch(action: CastingAction) {
    setState(previous => advanceCasting(previous, action))
  }

  useEffect(() => {
    if (closing) return
    if (values.length === 6) {
      const route = useApp.getState()
      if (route.page === '六爻起卦' && !route.result) showResult(coinRecord(question.trim(), values))
      return
    }
    if (!mode || !current) return
    const sound = window.setTimeout(() => play('coin'), reduced ? 0 : 465)
    const timer = window.setTimeout(() => {
      const next = mode === 'auto' && values.length < 5 ? toss() : undefined
      setState(previous => advanceCasting(previous, { type: 'finish', next }))
    }, reduced ? 150 : 720)
    return () => { clearTimeout(timer); clearTimeout(sound) }
  }, [mode, current, values, question, reduced, setState, closing])

  return <div className="page coins-page">
    <PageTitle title="六爻起卦" english="I Ching" />
    <div className="coin-question">
      <input aria-label="所问事项" placeholder="写下此刻最想问的一件事" maxLength={120}
        value={question} disabled={locked} onChange={event => dispatch({ type: 'question', text: event.target.value })} />
      <div className="quick-questions">{samples.map(text => <button key={text} className="chip" disabled={locked}
        onClick={() => dispatch({ type: 'question', text })}>{text}</button>)}</div>
    </div>
    <div className="casting-columns">
      <div className="panel casting-table">
        <h2 aria-live="polite">{mode ? '铜钱翻转中' : values.length === 6 ? '六爻已成' : values.length ? '准备起第 ' + (values.length + 1) + ' 爻' : '静心默念所问之事'}</h2>
        <div className={'coin-tray' + (mode ? ' tossing' : '')} key={values.length}>
          {coins.map((value, i) => <Coin key={i} value={value} />)}
        </div>
        <small>字面计 2，背面计 3。老阴与老阳为动爻。</small>
        <div className="casting-buttons">
          <button className="primary" disabled={!question.trim() || !!mode}
            onClick={() => dispatch({ type: 'start', mode: 'single', coins: toss() })}><Coins />抛掷铜钱</button>
          <button className="secondary" disabled={!question.trim() || !!mode}
            onClick={() => dispatch({ type: 'start', mode: 'auto', coins: toss() })}>连续起卦</button>
        </div>
      </div>
      <div className="panel casting-lines">
        <div className="casting-status">
          <h2>六爻卦象</h2>
          <span aria-live="polite">{values.length} / 6</span>
          <button className="link" disabled={!locked} onClick={() => dispatch({ type: 'reset' })}><RotateCcw />重置</button>
        </div>
        <Lines values={values} />
      </div>
    </div>
  </div>
}
