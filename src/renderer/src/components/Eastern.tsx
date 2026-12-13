import { play } from '../engine/audio'
import { useEffect, useState } from 'react'
import { CalendarDays, Clock3, Coins, Compass, LockKeyhole, RefreshCw } from 'lucide-react'
import { motion } from 'framer-motion'
import { almanac, branches, lunarMonths, monthDays, months, pad, type Birth } from '../engine/calendar'
import { line, toss, type Toss } from '../engine/oracle'
import { birthRecord, coinRecord, type Reading } from '../engine/record'
import { showResult, useApp } from '../state'
import { Astrolabe, Spark } from './Art'

const range = (n:number, start=0) => Array.from({length:n},(_,i) => i+start)
const original:Birth = {name:'', year:1995, month:1, day:1, hour:12, minute:0, gender:'男', lunar:false}
export function BirthForm() {
  const [b,set] = useState(()=>{
    const {retry}=useApp.getState()
    return retry?.kind==='八字排盘' ? retry.birth : original
  })
  const [precise,setPrecise] = useState(true)
  const change = (patch:Partial<Birth>) => {
    const next = {...b,...patch}
    if (next.month<0 && !months(next.year,next.lunar).includes(next.month)) next.month = -next.month
    next.day = Math.min(next.day,monthDays(next))
    set(next)
  }
  const max = new Date().getFullYear()
  function select(key:'year'|'month'|'day'|'hour'|'minute',label:string,values:number[],name:(n:number)=>string) {
    return <select aria-label={label} value={b[key]} onChange={e=> change({[key]:Number(e.target.value)})}>
      {values.map(n=><option key={n} value={n}>{name(n)}</option>)}
    </select>
  }
  return <div className="birth">
    <Astrolabe/>
    <form className="panel birth-form" onSubmit={e=>{ e.preventDefault();showResult(birthRecord(b)) }}>
      <div className="section-heading"><Spark size={24}/><h1>生辰信息</h1><span/></div>
      <div className="flex gap-5">
        <label className="flex-1">姓名 / 称呼 <small>选填</small>
          <input value={b.name} maxLength={20} placeholder="请输入称呼" onChange={e=>change({name:e.target.value})}/>
        </label>
        <div className="w-[132px]">性别<div className="seg">
          {(['男','女'] as const).map(g=><button type="button" key={g} aria-pressed={b.gender===g} onClick={()=>change({gender:g})}>{g}</button>)}
        </div></div>
      </div>
      <div>历法<div className="seg">{['公历','农历'].map((l,i)=>
        <button type="button" key={l} aria-pressed={b.lunar===!!i} onClick={()=>change({lunar:!!i})}>{l}</button>)}</div>
      </div>
      <div><span className="field-name"><CalendarDays/>出生日期</span>
        <div className="date-row">
          {select('year','出生年份',range(max-1899,1900).reverse(),n=>n+' 年')}
          {select('month','出生月份',months(b.year,b.lunar),n=>(b.lunar ? (n<0?'闰':'')+lunarMonths[Math.abs(n)-1] : pad(n))+' 月')}
          {select('day','出生日期',range(monthDays(b),1),n=>pad(n)+' 日')}
        </div>
      </div>
      <div>
        <div className="flex justify-between items-center"><span className="field-name"><Clock3/>出生时间</span>
          <button type="button" className="link text-xs" onClick={()=>{if(precise) change({hour:Math.floor((b.hour+1)%24/2)*2,minute:0});setPrecise(!precise)}}><RefreshCw size={12}/>{precise?'切换十二时辰':'切换精确时间'}</button>
        </div>
        {precise ? <div className="flex gap-3">{select('hour','出生小时',range(24),n=>pad(n)+' 时')}{select('minute','出生分钟',range(60),n=>pad(n)+' 分')}</div> :
          select('hour','出生时辰',range(12).map(i=>2*i),n=>branches[n/2]+'时　'+pad((n+23)%24)+':00 – '+pad(n)+':59　·　取 '+pad(n)+':00')}
      </div>
      <button className="primary wide" type="submit"><Spark/>开始排盘<Spark/></button>
      <p className="quiet"><LockKeyhole size={12}/>生辰信息仅保存在本机</p>
    </form>
  </div>
}
type BaZi = Extract<Reading,{kind:'八字排盘'}>
export function Chart({record:r}:{record:BaZi}) {
  const a = r.data
  return <>
    <p className="muted">{r.birth.gender}　·　公历 {a.solar}　·　农历 {a.lunar}　·　属{a.animal}　·　{a.sign}</p>
    <div className="grid grid-cols-[1.6fr_1fr] gap-4">
      <div className="panel">
        <h2>四柱命盘</h2>
        <table><thead><tr><th>四柱</th>{a.pillars.map(p=><th key={p.label}>{p.label}</th>)}</tr></thead>
          <tbody>{['十神','天干','地支','藏干','副星','纳音'].map((label,i)=><tr key={label}><td>{label}</td>
            {a.pillars.map(p=><td key={p.label}>{i===1||i===2 ?
              <b className="gan" data-phase={p.wx[i-1]}>{p.text[i-1]}</b> :
              [p.god,'','',p.hidden.join(' '),p.minor.join(' '),p.sound][i]}</td>)}</tr>)}</tbody>
        </table>
      </div>
      <div className="panel"><h2>五行分布</h2>
        {a.distribution.map(d=><div key={d.element} className="energy" data-phase={d.element}><b>{d.element}</b>
          <div><motion.i initial={{width:0}} animate={{width:d.percent+'%'}}/></div><span>{d.count} 个</span><span>{d.percent}%</span>
        </div>)}
        <p className="gold mt-4">日主 {a.pillars[2].text[0]}{a.master} · {a.strength}　喜用参考 {a.useful.join('、')}</p>
        <small>八字明干支各计一份。强弱另去日干，月令计三份，同类与生我共 {a.support}/9。按扶抑简评，中和取少者。</small>
      </div>
    </div>
    <div className="panel"><div className="flex gap-5 items-baseline"><h2>八步大运</h2><span className="muted">{a.start}</span></div>
      <div className="flex justify-between">{a.luck.map(d=><div key={d.from} className="text-center">
        <small>虚岁 {d.age}</small><h3>{d.text}</h3><small>{d.from}–{d.to}</small></div>)}</div>
    </div>
    <div className="grid grid-cols-2 gap-4">{a.notes.map(([title,body])=>
      <div key={title} className="panel"><h2>{title}</h2><p>{body}</p></div>)}</div>
    <small>按输入的钟表时间排盘，未校正真太阳时。以立春分年，子夜换日，流年按排盘日计算。</small>
  </>
}
const lineNames = ['初','二','三','四','五','上']
function Lines({values,changed=false}:{values:Toss[],changed?:boolean}) {
  return <div className="lines">{lineNames.map((name,i)=>{
    const l = values[i] && line(values[i])
    return <div key={name} className="line"><span>{name}爻</span>
      {l ? <motion.i initial={{scaleX:0}} animate={{scaleX:1}} className={(changed ? l.changed : l.yang) ? 'solid':'broken'}/> : <i/>}
      <span className={l?.moving?'gold':''}>{l ? changed ? (l.changed?'阳':'阴') : l.value+' '+l.label+(l.moving?' · 动':'') : '待起'}</span>
    </div>
  })}</div>
}
function Coin({value}:{value:number}) {
  return <svg viewBox="-54 -54 108 108" width="100" height="100" className="coin" aria-label={value===2?'字面':'背面'}>
    <defs><linearGradient id={'bronze'+value} x2=".7" y2="1">
      {['#7b451d','#edbe73','#955623','#f3be72','#885128'].map((c,i)=><stop key={c} offset={i/4} stopColor={c}/>)}
    </linearGradient></defs>
    <path fill={`url(#bronze${value})`} fillRule="evenodd" d="M0-50A50 50 0 1 1 0 50A50 50 0 1 1 0-50M-10-10H10V10H-10Z"/>
    <g fill="none" stroke="#643813" strokeWidth="2"><circle r="47"/><circle r="42"/><rect x="-13" y="-13" width="26" height="26"/></g>
    {['乾','隆','通','宝'].map((c,i)=><text key={i} x={[0,0,28,-28][i]} y={[-28,28,0,0][i]+7} fill="#512e16" fontSize="19" textAnchor="middle" fontWeight="bold">{value===2?c:'✧'}</text>)}
  </svg>
}
export function CoinRitual() {
  const [question,Q] = useState(()=>useApp.getState().retry?.title ?? '')
  const [values,V] = useState<Toss[]>([])
  const [mode,M] = useState<'single'|'auto'|null>(null)
  const [coins,C] = useState<Toss>([2,3,2])
  useEffect(()=>{
    if(!mode) return
    const next = toss()
    C(next)
    const sound = setTimeout(()=>play('coin'),570)
    const timer = setTimeout(()=>{
      const all = [...values,next]
      if(all.length===6) {
        showResult(coinRecord(question.trim(),all))
        V([]);M(null)
      } else {
        V(all)
        if(mode==='single') M(null)
      }
    },850)
    return ()=>{clearTimeout(timer);clearTimeout(sound)}
  },[mode,values,question])
  const locked = !!mode || !!values.length
  return <div className="padded">
    <div className="section-heading"><Spark/><h1>六爻问事</h1><span/></div>
    <input aria-label="所问事项" placeholder="此刻，你最想问的一件事是…" maxLength={120} disabled={locked} value={question} onChange={e=>Q(e.target.value)}/>
    <div className="flex gap-2 mt-3">{['近期事业如何发展？','如何改善这段关系？','眼前的选择该如何权衡？'].map(s=>
      <button key={s} disabled={locked} className="chip" onClick={()=>Q(s)}>{s}</button>)}</div>
    <div className="grid grid-cols-[1.32fr_1fr] gap-6 mt-6">
      <div className="panel text-center">
        <h2>{mode ? '铜钱翻转中' : '静心默念所问之事'}</h2>
        <div className="flex justify-center gap-5 my-7" style={{perspective:650}}>{coins.map((v,i)=>
          <motion.div key={values.length+'-'+i} animate={mode ? {rotateX:[0,720,1080],y:[0,-28,0,-5,0],rotateZ:[0,i*20-30,0]} : {}} transition={{duration:.66,delay:i*.035}}><Coin value={v}/></motion.div>)}</div>
        <p className="muted">字面计 2 · 背面计 3　老阴与老阳为动爻</p>
        <div className="flex gap-3 justify-center mt-7">
          <button className="primary" disabled={!question.trim()||!!mode} onClick={()=>M('single')}><Coins/>抛掷铜钱</button>
          <button className="secondary" disabled={!question.trim()||!!mode} onClick={()=>M('auto')}>连续起卦</button>
        </div>
      </div>
      <div className="panel">
        <div className="flex justify-between"><h2>六爻卦象　{values.length} / 6</h2>
          <button className="link text-xs" disabled={!locked} onClick={()=>{M(null);V([])}}>重置</button></div>
        <Lines values={values}/>
      </div>
    </div>
  </div>
}
export function HexResult({record:r}:{record:Extract<Reading,{kind:'六爻起卦'}>}) {
  return <div className="grid grid-cols-2 gap-5">
    {[r.data.original,r.data.changed].map((h,i)=><div className="panel space-y-3" key={i}>
      <h2>{i?'变卦':'本卦'} · {h.name}　<small>{h.upper}上{h.lower}下　{h.fortune}</small></h2>
      <Lines values={r.tosses} changed={!!i}/>
      <p><b>卦辞　</b>{h.judgment}</p><p><b>象辞　</b>{h.image}</p>
      <p className="gold">{i && h.code===r.data.original.code?'六爻皆静，本卦不变。':''}{h.meaning}</p>
    </div>)}
  </div>
}

export function Today() {
  const [a,set] = useState(()=>almanac(new Date()))
  useEffect(()=>{
    const t = setInterval(()=>set(almanac(new Date())),60000)
    return ()=>clearInterval(t)
  },[])
  return <div className="padded space-y-5">
    <div className="panel flex items-center justify-between">
      <div><h1>{a.solar.replaceAll('-',' · ')}　{a.week}</h1><p className="mt-3">{a.lunar}　　{a.ganzhi}</p></div>
      <div className="text-right"><h3>{a.term}　<small>下个节气 {a.next}</small></h3><p className="mt-2">值日星神　{a.star}</p></div>
    </div>
    <div className="grid grid-cols-2 gap-5">{[a.yi,a.ji].map((items,i)=>
      <div key={i} className="panel flex gap-5 min-h-36"><strong className="stamp" data-phase={i?'火':'木'}>{i?'忌':'宜'}</strong>
        <p className="leading-8">{items.join('　')}</p></div>)}</div>
    <div className="panel flex justify-around">{a.directions.map(([god,d])=>
      <h3 key={god} className="flex items-center gap-3"><Compass size={20}/>{god} · {d}</h3>)}</div>
    <div className="panel"><h2>今日能量建议</h2><p>{a.advice}</p></div>
  </div>
}
