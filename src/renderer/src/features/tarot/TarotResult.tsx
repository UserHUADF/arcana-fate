import { useState } from 'react'
import type { Reading } from '../../../../domain/record'
import { TarotCardFace } from '../../components/TarotCardFace'
import { CardText } from './CardText'
import './cards.css'

type TarotReading = Extract<Reading, { kind: '塔罗占卜' }>

export default function TarotResult({ record }: { record: TarotReading }) {
  const [active, select] = useState(0)
  return <>
    <div className="panel tarot-summary">
      <h2>{record.spread} · 牌阵综述</h2>
      <p>{record.summary}</p>
    </div>
    <div className="result-cards" role="group" aria-label="查看牌位">
      {record.cards.map(({ card, reversed, slot }, index) => <button key={slot} onClick={() => select(index)}
        aria-pressed={active === index} aria-label={slot + ' · ' + card.nameZh + (reversed ? '逆位' : '正位')}>
        <TarotCardFace card={card} reversed={reversed} /><span>{slot}</span>
      </button>)}
    </div>
    <div className="panel"><CardText {...record.cards[active]} /></div>
  </>
}
