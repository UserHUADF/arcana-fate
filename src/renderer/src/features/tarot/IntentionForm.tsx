import { memo, useState } from 'react'
import { RotateCcw, Shuffle } from 'lucide-react'
import { deck } from '../../../../domain/data/tarot-deck'
import { spreads } from '../../../../domain/oracle'
import { TarotCardFace } from '../../components/TarotCardFace'
import { Ornament, PageTitle, Toggle } from '../../ui/Controls'
import type { Intention } from './ritual'

const layouts = [
  [[24, 16]],
  [[24, 7], [12, 24], [36, 24]],
  [[24, 25], [15, 16], [6, 7], [33, 16], [42, 7]],
  [[7, 9], [41, 9], [24, 16], [15, 26], [33, 26]]
]

function SpreadGlyph({ index }: { index: number }) {
  return <svg aria-hidden="true" viewBox="0 0 48 32" fill="currentColor" stroke="currentColor">
    {layouts[index].map(([x, y]) =>
      <rect key={x + '-' + y} x={x - 3.5} y={y - 5.5} width="7" height="11" rx="1.4" fillOpacity=".22" />)}
  </svg>
}

const CelestialFan = memo(function CelestialFan() {
  return <div className="tarot-illustration" aria-hidden="true">
    <svg className="tarot-orbits" viewBox="-230 -167 460 334" stroke="currentColor" fill="none">
      <circle r="142" strokeWidth=".7" opacity=".36" />
      <circle r="154" strokeDasharray="1 5" opacity=".46" />
      <ellipse rx="217" ry="64" transform="rotate(-16)" opacity=".25" strokeWidth=".8" />
      <ellipse rx="210" ry="83" transform="rotate(17)" opacity=".25" strokeWidth=".8" />
      {[-1, 1].map(side => <g key={side} transform={'scale(' + side + ' 1)'}>
        <path d="M-182-86l2 10 7 2-7 2-2 10-2-10-7-2 7-2Z" fill="currentColor" />
        <circle cx="-206" cy="-46" r="2" fill="currentColor" />
        <circle cx="-99" cy="-116" r="2.2" fill="currentColor" />
        <circle cx="-194" cy="73" r="2.6" />
      </g>)}
    </svg>
    {[17, 18, 19].map(index => <TarotCardFace key={index} card={deck[index]} />)}
  </div>
})

function Guide({ index }: { index: number }) {
  const spread = spreads[index]
  return <div className="spread-guide" data-testid="spread-guide" data-spread={spread.name}>
    <CelestialFan />
    <div className="spread-description">
      <h2><Ornament />{spread.name}<Ornament /></h2>
      <p>{spread.tip}</p>
      <ol aria-label="牌位顺序">
        {spread.slots.map((slot, i) => <li key={slot}><span>{i + 1}</span>{slot}</li>)}
      </ol>
    </div>
  </div>
}

interface Props {
  intention: Intention
  allow: boolean
  percent: number
  onEdit(patch: Partial<Intention>): void
  onStart(): void
  onReset(): void
}

export function IntentionForm({ intention, allow, percent, onEdit, onStart, onReset }: Props) {
  const [preview, setPreview] = useState<number>()
  const changed = intention.question !== '' || intention.spread !== 0 || intention.allow !== undefined

  return <div className="page tarot-setup">
    <div className="tarot-fields">
      <PageTitle title="仪式占卜" english="Tarot Reading">
        {changed && <button className="link" onClick={() => { setPreview(undefined); onReset() }}>
          <RotateCcw />重置
        </button>}
      </PageTitle>
      <label className="tarot-question">
        <span>心中的问题<small>{intention.question.length} / 120</small></span>
        <textarea aria-label="塔罗问题" placeholder="写下你的问题，或在心中默念…" maxLength={120}
          value={intention.question} onChange={event => onEdit({ question: event.target.value })} />
      </label>
      <fieldset>
        <legend>选择牌阵</legend>
        <div className="spreads">
          {spreads.map((item, index) => <button key={item.name} className="spread" aria-label={item.name}
            aria-pressed={index === intention.spread} aria-describedby={'spread-tip-' + index}
            onPointerEnter={() => setPreview(index)} onPointerLeave={() => setPreview(undefined)}
            onFocus={() => setPreview(index)} onBlur={() => setPreview(undefined)}
            onClick={() => { onEdit({ spread: index }); setPreview(index) }}>
            <SpreadGlyph index={index} />
            <span>{item.name}<small>{item.slots.length} 张</small></span>
            <span className="sr-only" id={'spread-tip-' + index}>{item.tip} {item.slots.join('、')}</span>
          </button>)}
        </div>
      </fieldset>
      <div className="tarot-reverse">
        允许逆位 <small>概率 {allow ? percent : 0}%</small>
        <Toggle title="允许逆位" value={allow} onChange={value => onEdit({ allow: value })} />
      </div>
      <button className="primary wide" onClick={onStart}><Shuffle />开始洗牌</button>
    </div>
    <Guide index={preview ?? intention.spread} />
  </div>
}
