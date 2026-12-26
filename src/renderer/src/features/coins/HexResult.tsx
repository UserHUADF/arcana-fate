import type { Reading } from '../../../../domain/record'
import { Lines } from './Figures'
import './coins.css'

export function HexResult({ record }: { record: Extract<Reading, { kind: '六爻起卦' }> }) {
  const { original, changed, lines } = record.data
  const moving = lines.filter(line => line.moving).length
  return <>
    <p className="muted">{moving ? '共有 ' + moving + ' 条动爻。由下至上，动爻阴阳互换得到变卦。' : '六爻皆静，本卦不变。'}</p>
    <div className="hex-result">
      {[original, changed].map((hexagon, index) => <div className="panel" key={index}>
        <h2>{index ? '变卦' : '本卦'} · {hexagon.name}</h2>
        <small>{hexagon.upper}上{hexagon.lower}下　·　{hexagon.fortune}</small>
        <Lines values={record.tosses} changed={index === 1} />
        <p><b>卦辞</b>　{hexagon.judgment}</p>
        <p><b>象辞</b>　{hexagon.image}</p>
        <p className="hex-meaning">{hexagon.meaning}</p>
      </div>)}
    </div>
  </>
}
