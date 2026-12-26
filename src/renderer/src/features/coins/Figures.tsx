import { useId } from 'react'
import { line, type Toss } from '../../../../domain/oracle'

const names = ['初', '二', '三', '四', '五', '上']
const characters = ['乾', '隆', '通', '宝']

export function Lines({ values, changed = false }: { values: Toss[], changed?: boolean }) {
  return <ol className="hex-lines">
    {names.map((name, index) => {
      const result = values[index] && line(values[index])
      const solid = result && (changed ? result.changed : result.yang)
      return <li key={name} className={result?.moving ? 'moving' : ''}>
        <span>{name}爻</span>
        <i className={result ? (solid ? 'yang' : 'yin') : ''} />
        <span>{result
          ? changed ? (solid ? '阳' : '阴') : result.value + ' ' + result.label + (result.moving ? ' · 动' : '')
          : '待起'}</span>
      </li>
    })}
  </ol>
}

export function Coin({ value }: { value: number }) {
  const id = useId()
  return <svg viewBox="-55 -55 110 110" role="img" aria-label={value === 2 ? '字面' : '背面'}>
    <defs>
      <linearGradient id={id} x1=".15" y1="0" x2=".75" y2="1">
        {['#876135', '#f5d698', '#b6894b', '#dab376', '#845630'].map((color, index) =>
          <stop key={color} offset={index / 4} stopColor={color} />)}
      </linearGradient>
    </defs>
    <path fill={'url(#' + id + ')'} fillRule="evenodd" d="M0-51A51 51 0 1 1 0 51A51 51 0 1 1 0-51M-10-10H10V10H-10Z" />
    <g fill="none" stroke="#654621" strokeWidth="1.5">
      <circle r="48" /><circle r="43" />
      <rect x="-13" y="-13" width="26" height="26" />
      <circle r="45" strokeDasharray="1 3" />
    </g>
    {characters.map((character, index) =>
      <text key={character} x={[0, 0, 28, -28][index]} y={[-28, 28, 0, 0][index] + 7}
        fill="#533716" fontFamily="KaiTi, STKaiti, var(--serif)" fontSize="21" textAnchor="middle" fontWeight="600">
        {value === 2 ? character : '✧'}
      </text>)}
  </svg>
}
