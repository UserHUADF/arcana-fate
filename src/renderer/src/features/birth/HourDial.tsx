import { memo, useId, type KeyboardEvent } from 'react'
import { branches } from '../../../../domain/calendar'
import { trigrams } from '../../../../domain/data/iching-hexagrams'
import { branchRange, branchTitle, range } from './model'

const directions = ['乾', '巽', '坎', '艮', '坤', '震', '离', '兑'] as const
const dialBranches = [...branches.slice(6), ...branches.slice(0, 6)]

const Engraving = memo(function Engraving() {
  return <>
    {[79, 83, 99, 135, 140, 189, 194, 207, 216].map((r, i) =>
      <circle r={r} key={r} opacity={[.8, .35, .45, .32, .8, .7, .4, .9, .5][i]}
        strokeDasharray={r === 216 || r === 99 ? '1 4' : undefined} />)}
    {range(144).map(i =>
      <path key={i} transform={'rotate(' + i * 2.5 + ')'} opacity={i % 3 ? .4 : .95}
        d={'M0-206v' + (i % 12 === 0 ? 12 : i % 3 ? 4 : 8)} />)}
    {range(12).map(i => <g key={i} transform={'rotate(' + i * 30 + ')'}>
      <path d="M0-208V-219" opacity=".8" />
      <path d="M0-225 3-215 0-209-3-215Z" fill="currentColor" stroke="none" />
      <g transform="rotate(15)">
        <path d="M0-189V-140" opacity=".48" />
        <path d="M0-170 2-165 0-160-2-165Z" fill="currentColor" stroke="none" />
      </g>
    </g>)}
    {directions.map((name, i) => <g key={name} transform={'rotate(' + i * 45 + ')'}>
      <path d="M0-85 60-60V0L0 85 -60 60" opacity=".17" />
      <path d="M0-85 5-91 0-97-5-91Z" opacity=".65" />
      <circle cy="-91" r="1.5" fill="currentColor" />
      <path transform="rotate(22.5)" d="M0-102V-133M-3-117 0-122 3-117 0-112Z" opacity=".55" />
      {[...trigrams[name]].map((bit, j) => <path key={j}
        d={bit === '1' ? 'M-16 0H16' : 'M-16 0H-3.5M3.5 0H16'} opacity=".92"
        transform={'translate(0 ' + (-109 - j * 8) + ')'} strokeWidth="4" />)}
    </g>)}
    {range(36).map(i => <g key={i} transform={'rotate(' + i * 10 + ')'}>
      <circle cy={-226 - (i * 19) % 12} r={i % 5 === 1 ? 1.6 : .8} opacity={i % 3 ? .75 : .38} fill="currentColor" stroke="none" />
    </g>)}
  </>
})

export function HourDial({ selected, choose }: { selected: number, choose: (index: number) => void }) {
  const id = useId()
  const angle = ((selected + 6) % 12) * 30

  function move(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const previous = event.key === 'ArrowLeft' || event.key === 'ArrowUp'
    if (!previous && event.key !== 'ArrowRight' && event.key !== 'ArrowDown') return
    event.preventDefault()
    const next = (index + (previous ? 11 : 1)) % 12
    choose(next)
    event.currentTarget.parentElement?.querySelector<HTMLButtonElement>('[data-branch="' + next + '"]')?.focus()
  }

  return <div className="dial-plate" role="group" aria-label="十二时辰盘，选择时辰">
    <div className="hour-dial">
      <svg viewBox="-240 -240 480 480" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.1">
        <defs>
          <radialGradient id={id + 'halo'}>
            <stop stopColor="var(--disc)" stopOpacity=".3" />
            <stop offset=".6" stopColor="var(--disc)" stopOpacity=".06" />
            <stop offset="1" stopColor="var(--disc)" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={id + 'moon'} x2=".85" y2="1">
            <stop stopColor="var(--disc-light)" />
            <stop offset=".52" stopColor="var(--disc)" />
            <stop offset="1" stopColor="var(--disc-dark)" />
          </linearGradient>
        </defs>
        <circle r="230" fill={'url(#' + id + 'halo)'} stroke="none" />
        <Engraving />
        <g key={selected} className="branch-mark" transform={'rotate(' + angle + ')'}>
          <circle cy="-165" r="21" strokeWidth="1.5" fill="var(--disc)" />
          <path d="M0-127-6-139H6Z" fill="currentColor" />
          <circle cy="-215" r="10" fill={'url(#' + id + 'halo)'} stroke="none" />
          <path d="M0-235 3-219 14-215 3-212 0-197-3-212-14-215-3-219Z" fill="currentColor" stroke="none" />
        </g>
        <circle r="74" stroke="none" fill={'url(#' + id + 'moon)'} />
        <g fill="var(--dial-ink)" stroke="none" textAnchor="middle">
          <text y="-39" fontSize="13" letterSpacing="4" x="2">时辰</text>
          <text y="18" fontSize="55" fontWeight="600" fontFamily="KaiTi, STKaiti, var(--serif)">{branches[selected]}</text>
          <text y="45" fontSize="15" fontFamily="Georgia, serif">{branchRange(selected)}</text>
        </g>
      </svg>
      {dialBranches.map((branch, i) => {
        const index = (i + 6) % 12
        const radians = i * Math.PI / 6
        return <button key={branch} type="button" aria-label={'选择' + branch + '时'} title={branchTitle(index)}
          aria-pressed={selected === index} data-branch={index} tabIndex={selected === index ? 0 : -1}
          onKeyDown={event => move(event, index)} onClick={() => choose(index)}
          style={{ left: (50 + Math.sin(radians) * 34.375) + '%', top: (50 - Math.cos(radians) * 34.375) + '%' }}>
          {branch}
        </button>
      })}
    </div>
  </div>
}
