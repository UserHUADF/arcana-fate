import { memo, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { ChevronLeft, ChevronRight, RefreshCw, Search, X } from 'lucide-react'
import { deck, elements, type TarotCard } from '../../../../domain/data/tarot-deck'
import { createDraft } from '../../app/draft'
import { TarotCardFace } from '../../components/TarotCardFace'
import { PageTitle } from '../../ui/Controls'
import { CardText } from './CardText'
import './cards.css'
import './library.css'

const filters = ['全部', '大阿卡纳', ...elements] as const
type Filter = typeof filters[number]
const useLibrary = createDraft<{ query: string, filter: Filter }>({ query: '', filter: '全部' })

const Thumbnail = memo(function Thumbnail({ card, index, open }: {
  card: TarotCard, index: number, open(index: number): void
}) {
  return <button aria-label={card.nameZh} aria-haspopup="dialog" onClick={() => open(index)}>
    <TarotCardFace card={card} />
  </button>
})

function Details({ cards, initial, onDismiss }: {
  cards: TarotCard[], initial: number, onDismiss(): void
}) {
  const modal = useRef<HTMLDialogElement>(null)
  const [selected, setSelected] = useState(initial)
  const [reversed, setReversed] = useState(false)
  const card = cards[selected]

  useLayoutEffect(() => {
    const element = modal.current!
    element.showModal()
    return () => element.close()
  }, [])

  function browse(delta: number) {
    if (cards.length < 2) return
    setSelected(index => (index + delta + cards.length) % cards.length)
    setReversed(false)
  }
  function navigate(event: KeyboardEvent) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    browse(event.key === 'ArrowLeft' ? -1 : 1)
  }
  return <dialog ref={modal} aria-label={card.nameZh + '牌义'} className="tarot-detail"
    onKeyDown={navigate} onClose={onDismiss} onClick={event => {
      if (event.target === event.currentTarget) event.currentTarget.close()
    }}>
    <div className="tarot-detail-content">
      <button className="icon tarot-close" aria-label="关闭牌义" onClick={() => modal.current?.close()}><X /></button>
      <div className="tarot-detail-art">
        <button className="tarot-focus-card" aria-label="翻转卡牌" onClick={() => setReversed(!reversed)}>
          <TarotCardFace key={card.id} card={card} reversed={reversed} />
        </button>
        {cards.length > 1 && <div className="tarot-pagination">
          <button className="icon" aria-label="上一张牌" onClick={() => browse(-1)}><ChevronLeft /></button>
          <small>{selected + 1} / {cards.length}</small>
          <button className="icon" aria-label="下一张牌" onClick={() => browse(1)}><ChevronRight /></button>
        </div>}
      </div>
      <div>
        <CardText card={card} reversed={reversed} />
        <button className="link" onClick={() => setReversed(!reversed)}>
          <RefreshCw />查看{reversed ? '正' : '逆'}位释义
        </button>
      </div>
    </div>
  </dialog>
}

export default function Library() {
  const [{ query, filter }, setSearch] = useLibrary()
  const [selected, open] = useState<number | null>(null)
  const keyword = query.trim().toLowerCase()
  const cards = deck.filter(card =>
    (filter === '全部' || filter === card.suit || filter === card.element) &&
    [card.nameZh, card.nameEn, card.code, ...card.keywordsUpright, ...card.keywordsReversed]
      .join(' ').toLowerCase().includes(keyword))

  return <div className="page library">
    <PageTitle title="78 张牌典" english="Tarot Library">
      <label className="search">
        <Search />
        <input type="search" aria-label="搜索牌典" value={query} placeholder="搜索牌名或关键词"
          onChange={event => setSearch({ filter, query: event.target.value })} />
      </label>
    </PageTitle>
    <div className="tarot-filters" role="group" aria-label="筛选牌典">
      {filters.map(name => <button key={name} className="chip" aria-pressed={filter === name}
        onClick={() => setSearch({ query, filter: name })}>
        {name.length === 1 && <i data-element={name} aria-hidden="true" />}{name}
      </button>)}
      <small role="status">共 {cards.length} 张</small>
    </div>
    <div className="grid">
      {cards.map((card, index) => <Thumbnail key={card.id} index={index} card={card} open={open} />)}
    </div>
    {!cards.length && <div className="tarot-empty">
      <p className="muted">没有匹配的牌，试试其他关键词或元素。</p>
      <button className="link" onClick={() => setSearch({ filter: '全部', query: '' })}>清除筛选</button>
    </div>}
    {selected !== null && <Details cards={cards} initial={selected} onDismiss={() => open(null)} />}
  </div>
}
