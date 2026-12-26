import { memo, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { ArrowLeft, ArrowRight, RotateCw, Scissors, Shuffle } from 'lucide-react'
import { spreads } from '../../../../domain/oracle'
import { TarotCardFace } from '../../components/TarotCardFace'
import { Ornament } from '../../ui/Controls'
import { fanCount, type Mixing, type Picking, type Revealing } from './ritual'

interface Props {
  ritual: Mixing | Picking | Revealing
  onRestart(): void
  onMix(split?: boolean): void
  onBegin(): void
  onTake(index: number): void
  onReveal(index?: number): void
}

function ShufflePile({ ritual, onMix, onBegin }: Pick<Props, 'onMix' | 'onBegin'> & { ritual: Mixing }) {
  const busy = ritual.phase === 'mixing'
  return <>
    <div className="tarot-pile" data-mixing={busy} aria-hidden="true">
      {Array.from({ length: 7 }, (_, i) => {
        const side = ritual.operation === '切牌' ? Math.sign(i - 3) : i % 2 === 0 ? 1 : -1
        return <div key={i} style={{ '--offset': i - 3, '--side': side } as CSSProperties}>
          <TarotCardFace />
        </div>
      })}
    </div>
    <p role="status" className="muted">{ritual.operation}{busy ? '中…' : '完成，可以切牌或开始抽牌'}</p>
    <div className="tarot-table-actions">
      <button className="secondary" disabled={busy} onClick={() => onMix()}><Shuffle />再次洗牌</button>
      <button className="secondary" disabled={busy} onClick={() => onMix(true)}><Scissors />切牌</button>
      <button className="primary" disabled={busy} onClick={onBegin}>开始抽牌<ArrowRight /></button>
    </div>
  </>
}

const CardBack = memo(function CardBack() { return <TarotCardFace /> })

function CardFan({ onTake, busy }: Pick<Props, 'onTake'> & { busy: boolean }) {
  const [cursor, setCursor] = useState(Math.floor(fanCount / 2))
  const fan = useRef<HTMLDivElement>(null)
  function move(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const next = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: fanCount - 1 }
    if (!Object.hasOwn(next, event.key)) return
    event.preventDefault()
    const target = (next[event.key as keyof typeof next] + fanCount) % fanCount
    fan.current?.querySelectorAll('button')[target].focus()
  }

  return <div className="fan" role="group" aria-label="选择一张牌，可用左右方向键切换" ref={fan}>
    {Array.from({ length: fanCount }, (_, index) => {
      const t = 2 * index / (fanCount - 1) - 1
      // Keep hit targets in separate columns while the visible backs overlap.
      return <button key={index} aria-label={'抽取第' + (index + 1) + '张'}
        aria-disabled={busy} tabIndex={index === cursor ? 0 : -1}
        onFocus={() => setCursor(index)} onKeyDown={event => move(event, index)}
        style={{ '--angle': t * 16 + 'deg', '--height-factor': t * t } as CSSProperties}
        onClick={() => { if (!busy) onTake(index) }}>
        <CardBack />
      </button>
    })}
  </div>
}

function CardSlots({ ritual, onReveal }: Pick<Props, 'onReveal'> & { ritual: Picking | Revealing }) {
  const slots = spreads[ritual.intention.spread].slots
  return <div className="tarot-slots" data-full={'turned' in ritual}>
    {slots.map((slot, index) => {
      const pick = ritual.picks[index]
      const visible = 'turned' in ritual && ritual.turned.includes(index)
      const next = index === ritual.picks.length
      return <div key={slot} data-next={next}>
        <button disabled={ritual.phase !== 'reveal' || visible}
          aria-label={visible ? slot + ' · ' + pick.card.nameZh + (pick.reversed ? '逆位' : '正位') : '翻开' + slot}
          onClick={() => onReveal(index)}>
          {pick ? <div className="tarot-flip" data-visible={visible} aria-hidden="true">
            <CardBack />
            {visible && <TarotCardFace card={pick.card} reversed={pick.reversed} />}
          </div> : <Ornament size={22} />}
        </button>
        <span>{slot}</span>
      </div>
    })}
  </div>
}

export function RitualTable({ ritual, onRestart, onMix, onBegin, onTake, onReveal }: Props) {
  const { question, spread } = ritual.intention
  const current = spreads[spread]
  const step = 'turned' in ritual ? '翻牌' : 'picks' in ritual ? '抽牌' : '洗牌'
  const heading = useRef<HTMLHeadingElement>(null)
  useLayoutEffect(() => { heading.current?.focus({ preventScroll: true }) }, [step])

  return <div className="page tarot-table" data-step={step}>
    <div className="tarot-table-title">
      <button className="link" onClick={onRestart}><ArrowLeft />重新提问</button>
      <h1 ref={heading} tabIndex={-1}>{current.name}</h1>
      <ol aria-label="占卜步骤">
        {['洗牌', '抽牌', '翻牌'].map(label =>
          <li key={label} aria-current={step === label ? 'step' : undefined}>{label}</li>)}
      </ol>
    </div>
    <p className="tarot-intention" title={question}>{question.trim() || '在心中默念你的问题'}</p>
    {'picks' in ritual ? <>
      <CardSlots ritual={ritual} onReveal={onReveal} />
      {'turned' in ritual ? <>
        <p className="muted" role="status">{ritual.phase === 'complete'
          ? '正在解读牌阵…' : '点击牌背逐张翻开，或一次揭示全部牌面'}</p>
        <button className="primary" disabled={ritual.phase === 'complete'} onClick={() => onReveal()}>
          <RotateCw />一键翻牌
        </button>
      </> : <>
        <p className="gold" role="status">{ritual.phase === 'placing'
          ? '已抽取 ' + ritual.picks.length + ' / ' + current.slots.length + ' 张'
          : '请抽取第 ' + (ritual.picks.length + 1) + ' 张牌　·　' + current.slots[ritual.picks.length]}</p>
        <CardFan onTake={onTake} busy={ritual.phase === 'placing'} />
      </>}
    </> : <ShufflePile ritual={ritual} onMix={onMix} onBegin={onBegin} />}
  </div>
}
