import type { TarotCard } from '../../../../domain/data/tarot-deck'

interface Props {
  card: TarotCard
  reversed: boolean
  slot?: string
}

export function CardText({ card, reversed, slot }: Props) {
  const keywords = reversed ? card.keywordsReversed : card.keywordsUpright
  const notes = [['感情', card.love], ['事业', card.career], ['财富', card.wealth], ['建议', card.advice]]
  return <div className="tarot-meaning" aria-live="polite">
    <small>{slot && slot + '　·　'}{card.nameEn}　/　{card.suit}　/　{card.element}</small>
    <h2>{card.nameZh} · {reversed ? '逆位' : '正位'}</h2>
    <div className="gold">{keywords.join('　·　')}</div>
    <p>{reversed ? card.meaningReversed : card.meaningUpright}</p>
    <dl>{notes.map(([key, body]) => <div key={key}>
      <dt>{key}</dt>
      <dd>{body}</dd>
    </div>)}</dl>
  </div>
}
