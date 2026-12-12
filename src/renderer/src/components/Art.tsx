import { trigrams } from '../data/iching-hexagrams'
import { branches } from '../engine/calendar'

const each = (n:number) => Array.from({length:n},(_,i) => i)
export function Spark({size=20}:{size?:number}) {
  return <svg aria-hidden width={size} height={size} viewBox="-20 -20 40 40" fill="currentColor">
    <path d="M0-20Q1-2 15 0Q1 2 0 20Q-1 2-15 0Q-1-2 0-20"/>
    <path opacity=".72" d="M-10-10L0-3L10-10L3 0L10 10L0 3L-10 10L-3 0Z"/>
  </svg>
}
export function Seal() {
  return <svg className="seal" aria-hidden viewBox="-85 -58 170 116" fill="none" stroke="currentColor" strokeWidth=".8">
    <circle r="34" strokeDasharray="1 3"/>
    <circle r="29"/>
    <path fill="currentColor" stroke="none" d="M-7-25A26 26 0 1 0 22 14A25 25 0 0 1-7-25"/>
    <ellipse rx="64" ry="15" transform="rotate(-23)" opacity=".7"/>
    <g transform="translate(6 -5)">
      {each(8).map(i => <path key={i} transform={`rotate(${i*45})`} d={i%2 ? 'M0-15L2 0H-2Z' : 'M0-24L2.8 0H-2.8Z'} fill="currentColor" stroke="none"/>)}
      <circle r="5" fill="var(--base)"/><circle r="2" fill="currentColor"/>
    </g>
    {[-1,1].map(d => <g key={d} transform={`scale(${d} ${d})`}>
      <path d="M0 39V52M-4 44H4M43-10H55M49-16V-4M-40-28V-18M-45-23H-35"/>
      <circle cx="49" cy="-10" r="1.6" fill="currentColor"/><circle cx="21" cy="-36" r="1"/>
      <circle cx="-50" cy="-10" r="1"/><circle cx="54" cy="9" r=".7"/>
    </g>)}
  </svg>
}

export function Astrolabe() {
  return <svg className="astrolabe" viewBox="-220 -220 440 440" aria-label="先天八卦与十二地支星盘" fill="none" stroke="currentColor" strokeWidth=".8">
    <defs>
      <linearGradient id="metal" x1="0" y1="0" x2=".7" y2="1">
        <stop stopColor="#a67639"/><stop offset=".32" stopColor="#ffe7aa"/><stop offset=".56" stopColor="#d1a15e"/><stop offset=".84" stopColor="#ffdf99"/><stop offset="1" stopColor="#b08042"/>
      </linearGradient>
      <radialGradient id="halo"><stop stopColor="#ffc965" stopOpacity=".4"/><stop offset=".28" stopColor="#d7943d" stopOpacity=".12"/><stop offset=".57" stopColor="#0a1530" stopOpacity=".3"/><stop offset="1" stopColor="#172b51" stopOpacity="0"/></radialGradient>
      <radialGradient id="flare"><stop stopColor="#fff"/><stop offset=".08" stopColor="#fff1c5"/><stop offset=".24" stopColor="#ffbf52" stopOpacity=".6"/><stop offset="1" stopColor="#ec9331" stopOpacity="0"/></radialGradient>
    </defs>
    <circle r="218" fill="url(#halo)" stroke="none"/>
    {[55,59,68,77,80,121,125,130,158,163,176,179,198].map((r,i)=>
      <circle r={r} key={r} opacity={i%3===0 ? .98 : .56} strokeWidth={i%4===0 ? 1.55 : .75} strokeDasharray={r===68 || r===198 ? '1 4' : undefined}/>)}
    <g className="orbit">{each(180).map(i=>
      <path key={i} d={`M0 -174v${i%5 ? 4 : 9}`} transform={`rotate(${i*2})`} opacity={i%5 ? .52 : .98}/>)}</g>
    {each(12).map(i=><g key={i} transform={`rotate(${i*30})`}>
      <path d="M0-179V-188M-2-184L0-189L2-184L0-179Z" fill="currentColor"/>
      <path transform="rotate(15)" d="M0-159V-130M-2-144L0-148L2-144L0-140Z" opacity=".65"/>
      <text y="-138" textAnchor="middle" fontSize="17" fill="currentColor" stroke="none">{branches[(6+i)%12]}</text>
    </g>)}
    {(['乾','巽','坎','艮','坤','震','离','兑'] as const).map((g,i)=><g key={g} transform={`rotate(${45*i})`}>
      <path d="M0-121L47-112L86-86L112-47L121 0" opacity=".28"/>
      <path transform="rotate(22.5)" d="M0-121V-80M0-112L3-101L0-90L-3-101Z" opacity=".65"/>
      {[...trigrams[g]].map((bit,j)=><path key={j} d={bit==='1'?'M-17 0H17':'M-17 0H-3M3 0H17'} transform={`translate(0 ${-92-j*8})`} strokeWidth="4.3"/>)}
      <path d="M0-76L54 54L-76 0Z" opacity=".38"/>
      <path d="M0-58L5-65L0-78L-5-65Z" fill="var(--base)"/>
      <circle cy="-65" r="1.8" fill="currentColor"/>
      <path d="M0-180V-212M-7-196H7M0-209L3-196L0-183L-3-196Z" fill="currentColor"/>
      <circle cy="-196" r={i%2 ? 9 : 18} fill="url(#flare)" stroke="none"/>
    </g>)}
    <g transform="rotate(30)">
      <circle r="48" fill="#0b1426" stroke="url(#metal)" strokeWidth="2"/>
      <path d="M0-48A48 48 0 0 0 0 48A24 24 0 0 0 0 0A24 24 0 0 1 0-48" stroke="none" fill="url(#metal)"/>
      <circle cy="-24" r="6" fill="url(#metal)"/><circle cy="24" r="6" fill="#0b1426" stroke="none"/>
    </g>
    {each(32).map(i => <g key={i} transform={`rotate(${i*11.25+5})`}>
      <circle cy={-186-i*13%27} r={i%3 ? .65 : 1.3} fill="currentColor" stroke="none"/>
    </g>)}
  </svg>
}
