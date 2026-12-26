import { useId } from 'react'
import { suits, type TarotCard } from '../../../domain/data/tarot-deck'

const roman = ['0','I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX','XXI']
// 每个符号都以局部中心为原点，依次对应愚者到世界。
const emblems = [
  'M-28 29L-19 7L-2 20L-6 29M-17 5L-5-9L-9-19L0-27M-22-9L-5-9L11-16M-6-8L5 5L20 4M-9-8L-12 8L-17 9M-17-1L10-28L16-22L10-15M17-10L20-17L23-10L29-7L23-5L20 1L17-5L11-7Z',
  'M-22 21L18-19M-19 24L21-16M5-22L12-25L15-32L18-25L25-22L18-19L15-12L12-19ZM-20-5C-40-25-17-26-8-16S9-6 5-17S-10-17-20-5M6 11H26Q25 23 16 23Q7 23 6 11M16 23V30M9 30H23',
  'M-19 19V-19M19 19V-19M-25-19H-13L-16-25H-22ZM13-19H25L22-25H16ZM-25 20H-13M13 20H25M-11-9A11 11 0 0 0 11-9Q0 4-11-9ZM0 5V17M-6 11H6M-20 25Q0 35 20 25',
  'M0 30V16M-9 23H9M0 16A15 15 0 1 1 .1 16M-15-15L-23-28L-10-22L0-33L10-22L23-28L15-15ZM-23 20Q-34 10-29-5Q-15 3-23 20M23 20Q34 10 29-5Q15 3 23 20',
  'M-21-3L-28-24L-12-13L0-30L12-13L28-24L21-3ZM-21 3H21M0 30L-17 18V8H17V18ZM0 9V25M-8 16H8',
  'M0-32V19M-8-23H8M-14-14H14M-21-5H21M-18 9L16 30M18 9L-16 30M-14 7A5 5 0 1 1-15 6ZM14 7A5 5 0 1 0 15 6Z',
  'M0 28C-38 0-28-21-14-18Q-5-17 0-8Q5-17 14-18C28-21 38 0 0 28ZM0-32V-18M-8-25H8M-21 3Q-10 4 0 15Q10 4 21 3',
  'M-28-13L0-32L28-13ZM-20-11V9H20V-11M-24 9H24L18 20H-18ZM-16 20A6 6 0 1 0-4 20M4 20A6 6 0 1 0 16 20M0-7L6 0L0 7L-6 0Z',
  'M-18-9L-24-23L-10-17L0-26L10-17L24-23L18-9L24 5L14 21L0 30L-14 21L-24 5ZM-15 0L-6 4L-3 13M15 0L6 4L3 13M-6 11L0 17L6 11ZM0 17V23M-6 21L0 23L6 21',
  'M-19-13H19L12 20H-12ZM-24-13L0-27L24-13ZM-8-22Q0-39 8-22M-14 26H14M0-6L3 1L10 4L3 7L0 14L-3 7L-10 4L-3 1Z',
  'M0-27A27 27 0 1 0 .1-27M0-18A18 18 0 1 0 .1-18M0-27V27M-27 0H27M-19-19L19 19M-19 19L19-19M0-5A5 5 0 1 0 .1-5',
  'M0-30V24M-12 27H12M-24-13L0-18L24-13M-21-13L-31 8H-10ZM21-13L10 8H31ZM-31 8Q-21 22-10 8M10 8Q21 22 31 8M0-30L-4-24H4Z',
  'M-26-27H26M-21-27V20M21-27V20M0-27V10M0-18L12-6H-9M-13 1L0 10L13 1M0 11A8 8 0 1 1-.1 11M0 8A12 12 0 1 0 .1 8',
  'M-11 14V8C-36-8-15-27 0-27S36-8 11 8V14ZM-6 14V9M0 14V9M6 14V9M-14-8L-4-6L-10-1ZM14-8L4-6L10-1ZM0-2L-3 4H3ZM-23 14L21 30M-21 30L23 14',
  'M-29-25H-5Q-5-11-17-11Q-29-11-29-25M-17-11V-3M-25-3H-9M5 6H29Q29 20 17 20Q5 20 5 6M17 20V28M9 28H25M-5-21Q15-15 17 5M-6-15Q4-12 10 5',
  'M-26-16H26L-16 16L0-30L16 16ZM-14-16L0 27L14-16M-17 23C-31 23-29 9-21 9S-12 22-3 21M17 23C31 23 29 9 21 9S12 22 3 21',
  'M-20 30L-13-11L-24-19L-18-27L-8-17L0-27L6-16L19-20L14-8L21 30ZM19-33L-3 0H7L-8 23L25-8H12L29-33ZM-11 15V7H-6V15',
  'M0-32L5-8L21-21L8-5L32 0L8 5L21 21L5 8L0 32L-5 8L-21 21L-8 5L-32 0L-8-5L-21-21L-5-8ZM0-11L6 0L0 11L-6 0Z',
  'M6-27A27 27 0 1 0 24 14A25 25 0 0 1 6-27ZM15-16L18-8L26-5L18-2L15 6L12-2L4-5L12-8Z',
  'M0-18A18 18 0 1 0 .1-18M0-32V-23M0 23V32M-32 0H-23M23 0H32M-23-23L-16-16M23 23L16 16M-23 23L-16 16M23-23L16-16M-11-3Q-8-6-5-3M11-3Q8-6 5-3M-5 7Q0 11 5 7',
  'M24-28L-4-11L-25-6L-13 13L1-5L28-23ZM-13-8L-7 2M-4-11L2 7H21L14-20M3 0H14M8-6V6M-29 6L-34 9M-20 15L-24 24M-10 18L-10 29',
  'M0-31A22 31 0 1 1-.1-31M0-26A17 26 0 1 0 .1-26M-29-20L29 20M29-20L-29 20M0-15V15M-15 0H15M0-9L8 0L0 9L-8 0Z'
]
const tools = [
  'M-4 35V-20L0-33L4-20V35ZM-4-3Q-24-7-20-22Q-5-17-4-3M4 10Q22 7 19-10Q4-5 4 10M-7-19H7M-6 27H6',
  'M-23-22H23Q21 5 0 7Q-21 5-23-22ZM0 7V24L-15 31H15L0 24M-22-16Q-38-20-28-6L-14 0M22-16Q38-20 28-6L14 0M0-33V-12M-8-25H8',
  'M-6 14V-18L0-36L6-18V14ZM0-36V13M-19 17Q0 11 19 17M-3 16V29H3V16M0 29A4 4 0 1 0 .1 29',
  'M0-30A30 30 0 1 0 .1-30M0-26A26 26 0 1 0 .1-26M0-24L14 19L-22-7H22L-14 19Z'
]
const tint = {火:'#cc7544',水:'#3b96b3',土:'#4d9583',风:'#9287d4'}
const star = 'M0-7L1.6-1.6L7 0L1.6 1.6L0 7L-1.6 1.6L-7 0L-1.6-1.6Z'
const repeat = (n:number) => Array.from({length:n},(_,i)=>i)
export function TarotCardFace({card,reversed=false}:{card?:TarotCard,reversed?:boolean}) {
  const id = useId().replaceAll(':','')
  const accent = card ? tint[card.element] : '#345492'
  const major = card?.arcana==='major'
  return <div className="card-face">
    <svg viewBox="0 0 160 272" role="img" aria-label={card?.nameZh ?? '星盘牌背'} style={{transform:reversed?'rotate(180deg)':''}} stroke="#e7c482" strokeWidth=".9" fill="none">
      <defs><radialGradient id={id}><stop stopColor={accent}/><stop offset=".65" stopColor="#142039"/><stop offset="1" stopColor="#090e1d"/></radialGradient></defs>
      <rect x="1" y="1" width="158" height="270" rx="10" strokeWidth="2" fill={`url(#${id})`}/>
      <rect x="6" y="6" width="148" height="260" rx="6" opacity=".7"/>
      <path d="M11 29Q29 29 29 11H131Q131 29 149 29V243Q131 243 131 261H29Q29 243 11 243Z"/>
      {[1,-1].map(k=><g key={k} transform={`translate(80 136) scale(${k})`}>
        <path d="M-64-120H-46L-64-102ZM64-120H46L64-102ZM-63-80Q-49-58-63-36M63-80Q49-58 63-36"/>
        <path d={star} transform="translate(-60 -116)" fill="#ebce9b"/><path d={star} transform="translate(60 -116)" fill="#ebce9b"/>
      </g>)}
      <g transform={card?'translate(80 118)':'translate(80 136)'}>
        {[42,47,57,60].map(r=><circle r={r} key={r} strokeDasharray={r===47?'1 3':''}/>)}
        {repeat(36).map(i=><path key={i} transform={`rotate(${10*i})`} d={i%3?'M0-49V-54':'M-2-51L0-57L2-51L0-48Z'} opacity=".85"/>)}
        {card ? <>
          <path d="M0-78L56 0L0 78L-56 0Z" opacity=".75"/>
          <path d={major ? emblems[card.number] : tools[suits.indexOf(card.suit)-1]} stroke="#ffe6a9" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"/>
          {!major && card.number<=10 && repeat(card.number).map(i=><path key={i} transform={`rotate(${360*i/card.number}) translate(0 -51) scale(.48)`} d={star} fill="#ffe6ad"/>)}
          {!major && card.number>10 && <path transform="translate(0 -68)" d={['M-6 0H6M0-6V6','M-9 4L0-6L9 4M-6 7H6','M-11-5L-7 5H7L11-5L0 0Z','M-12-5L-7 5H7L12-5L4 0L0-8L-4 0Z'][card.number-11]}/>}
        </> : <>
          {repeat(8).map(i=><g key={i} transform={`rotate(${i*45})`}><path d="M0-42L10-10L0 0L-10-10ZM0-42V0"/><path d="M0-38L4-10L0 0Z" fill="#f0d397"/></g>)}
          <circle r="17" fill="#101a31"/><path d="M-1-12A12 12 0 1 0 11 4A11 11 0 0 1-1-12Z" fill="#f3d9a4"/>
          {[1,-1].map(k=><g key={k} transform={`scale(${k})`}><path d="M-53-30L0-105L53-30M-49-70Q0-39 49-70M-33-97Q0-73 33-97M0-62V-123"/>
            <path d={star} transform="translate(0 -101) scale(1.6)" fill="#edcd89"/><circle cy="-76" r="4" fill="#e8c586"/></g>)}
        </>}
      </g>
      {card && <g fill="#ffe3a3" stroke="none" textAnchor="middle">
        <text x="80" y="32" fontSize="15" letterSpacing="2">{roman[card.number]}</text>
        <path transform="translate(80 193)" d={star}/>
        <text x="80" y="220" fontSize="17" letterSpacing="1.5">{card.nameZh}</text>
        <text x="80" y="237" fontSize={card.nameEn.length>15?9:10.5}>{card.nameEn.toUpperCase()}</text>
        <text x="80" y="253" fontSize="9">{card.suit} · {card.element}</text>
      </g>}
    </svg>
    {reversed && <em>逆位</em>}
  </div>
}
