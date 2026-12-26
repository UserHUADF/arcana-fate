import type { Reading } from '../../../../domain/record'
import './chart.css'

type BirthRecord = Extract<Reading, { kind: '八字排盘' }>
type Data = BirthRecord['data']

function Pillars({ pillars }: Pick<Data, 'pillars'>) {
  return <div className="panel pillars">
    <h2>四柱命盘</h2>
    <table>
      <thead><tr><th scope="col">四柱</th>{pillars.map(pillar =>
        <th key={pillar.label} scope="col">{pillar.label}</th>)}</tr></thead>
      <tbody>
        {['十神', '天干', '地支', '藏干', '副星', '纳音'].map((label, i) => <tr key={label}>
          <th scope="row">{label}</th>
          {pillars.map(p => <td key={p.label}>
            {i === 1 || i === 2 ?
              <b className="pillar-symbol" data-phase={p.wx[i - 1]}>{p.text[i - 1]}</b> :
              [p.god, '', '', p.hidden.join(' '), p.minor.join(' '), p.sound][i]}
          </td>)}
        </tr>)}
      </tbody>
    </table>
  </div>
}

function Elements({ data }: { data: Data }) {
  return <div className="panel elements">
    <h2>五行分布</h2>
    <div className="element-list">
      {data.distribution.map(({ element, count, percent }) =>
        <div key={element} className="element-row" data-phase={element}>
          <b>{element}</b><div><i style={{ width: percent + '%' }} /></div>
          <span>{count} 个</span><span>{percent}%</span>
        </div>)}
    </div>
    <p className="element-master">日主 {data.pillars[2].text[0]}{data.master} · {data.strength}　喜用参考 {data.useful.join('、')}</p>
    <small>四干四支各计一份。强弱另去日干，月令计三份，同类与生我合计 {data.support}/9。</small>
  </div>
}

export function Chart({ record }: { record: BirthRecord }) {
  const { data } = record
  const year = new Date(record.time).getFullYear()
  return <>
    <p className="muted chart-subtitle">
      {record.birth.gender}　·　公历 {data.solar}　·　农历 {data.lunar}　·　属{data.animal}　·　{data.sign}
    </p>
    <div className="chart-overview">
      <Pillars pillars={data.pillars} />
      <Elements data={data} />
    </div>
    <div className="panel">
      <div className="luck-heading"><h2>八步大运</h2><small>{data.start}</small></div>
      <ol className="luck-list">
        {data.luck.map(step => <li key={step.from} className={step.from <= year && year <= step.to ? 'current' : undefined}>
          <small>虚岁 {step.age}</small><strong>{step.text}</strong><small>{step.from}–{step.to}</small>
        </li>)}
      </ol>
    </div>
    <div className="chart-notes">{data.notes.map(([title, body]) =>
      <div key={title} className="panel"><h2>{title}</h2><p>{body}</p></div>)}</div>
    <small>按输入的钟表时间排盘，未校正真太阳时。以立春分年，午夜换日，流年按排盘日计算。</small>
  </>
}
