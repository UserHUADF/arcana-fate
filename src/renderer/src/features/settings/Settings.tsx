import { ArrowLeft, SlidersHorizontal } from 'lucide-react'
import { prefer, returnToReading, useApp } from '../../state'
import { PageTitle, Toggle } from '../../ui/Controls'
import { LocalData } from './LocalData'
import { Connection } from './Connection'
import './settings.css'

function Preferences() {
  const reverse = useApp(state => state.reverse)
  const percent = useApp(state => state.percent)
  const sound = useApp(state => state.sound)
  const auto = useApp(state => state.auto)
  const disabled = useApp(state => Boolean(state.storageError))

  return <div className="panel preferences-panel">
    <div className="settings-heading"><SlidersHorizontal /><h2>占卜偏好</h2></div>
    <div className="preference-row">默认允许逆位
      <Toggle disabled={disabled} title="默认允许逆位" value={reverse} onChange={reverse => void prefer({ reverse })} />
    </div>
    <label className="preference-percent">
      逆位概率
      <input type="range" min="0" max="100" aria-label="逆位概率" aria-valuetext={percent + '%'}
        value={percent} disabled={disabled || !reverse}
        onChange={event => void prefer({ percent: event.target.valueAsNumber })} />
      <span>{percent}%</span>
    </label>
    <div className="preference-row">仪式音效
      <Toggle disabled={disabled} title="仪式音效" value={sound} onChange={sound => void prefer({ sound })} />
    </div>
    <div className="preference-row">自动存入档案
      <Toggle disabled={disabled} title="自动存入档案" value={auto} onChange={auto => void prefer({ auto })} />
    </div>
  </div>
}

export default function Settings() {
  const canReturn = useApp(({ returnRoute, history }) => !!returnRoute &&
    (!returnRoute.wasSaved || history.some(item => item.id === returnRoute.record.id)))
  return <div className="page settings-page">
    <PageTitle title="设置" english="Settings">
      {canReturn && <button className="chip" onClick={returnToReading}><ArrowLeft />返回解读</button>}
    </PageTitle>
    <div className="settings-layout">
      <Connection />
      <div className="settings-personal">
        <Preferences />
        <LocalData />
      </div>
    </div>
  </div>
}
