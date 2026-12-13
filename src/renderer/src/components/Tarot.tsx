import { play } from '../engine/audio'
import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, RefreshCw, RotateCw, Scissors, Search, Shuffle, X } from 'lucide-react'
import { LayoutGroup, motion } from 'framer-motion'
import { deck, elements, type TarotCard } from '../data/tarot-deck'
import { cut, draw, shuffle, spreads, type Draw } from '../engine/oracle'
import { tarotRecord, type Reading } from '../engine/record'
import { showResult, useApp } from '../state'
import { Spark } from './Art'
import { TarotCardFace } from './TarotCardFace'

export function Toggle({value,onChange,title}:{value:boolean,onChange:(v:boolean)=>void,title:string}) {
  return <button type="button" role="switch" aria-label={title} aria-checked={value} className="switch" onClick={()=>onChange(!value)}><span/></button>
}
function Pattern({index}:{index:number}) {
  const dots = [[[24,16]],[[24,7],[12,24],[36,24]],[[24,25],[15,16],[6,7],[33,16],[42,7]],[[7,9],[41,9],[24,16],[15,26],[33,26]]][index]
  return <svg width="46" height="34" viewBox="0 0 48 32" fill="none" stroke="currentColor">
    {dots.map(([x,y])=><rect key={x+'-'+y} x={x-3.5} y={y-5.5} width="7" height="11" rx="1.4" fill="currentColor" fillOpacity=".15"/>)}
  </svg>
}
function CardText({card:c,reversed}:{card:TarotCard,reversed:boolean}) {
  return <div className="card-text">
    <h2>{c.nameZh} · {reversed?'逆位':'正位'}　<small>{c.nameEn} / {c.element}</small></h2>
    <div className="gold mb-2">{(reversed ? c.keywordsReversed : c.keywordsUpright).join('　·　')}</div>
    <p>{reversed ? c.meaningReversed : c.meaningUpright}</p>
    <div className="grid grid-cols-2 gap-3 mt-4">
      {[['感情',c.love],['事业',c.career],['财富',c.wealth],['建议',c.advice]].map(([k,v])=><p key={k}><b>{k}　</b>{v}</p>)}
    </div>
  </div>
}
function Flip({card,turned,reversed}:{card:TarotCard,turned:boolean,reversed:boolean}) {
  return <div className="flip"><motion.div initial={false} animate={{rotateY:turned ? 180 : 0}} transition={{duration:.58}}>
    <div><TarotCardFace/></div>
    <div><TarotCardFace card={card} reversed={reversed}/>{turned && <i className="glint"/>}</div>
  </motion.div></div>
}
export function Tarot() {
  const reverse = useApp(s=>s.reverse)
  const percent = useApp(s=>s.percent)
  const [allow,setAllow] = useState(reverse)
  const retry = useApp(s=>s.retry?.kind==='塔罗占卜' ? s.retry : null)
  const [index,choose] = useState(()=>Math.max(0,spreads.findIndex(s=>s.name===retry?.spread)))
  const [question,Q] = useState(retry && retry.title!==retry.spread ? retry.title : '')
  const [stage,step] = useState(0)
  const [mix,setMix] = useState({type:'洗牌',id:0})
  const [pile,P] = useState<TarotCard[]>([])
  const [picks,D] = useState<Draw[]>([])
  const [turned,T] = useState<number[]>([])
  const [busy,B] = useState(false)
  const spread = spreads[index]
  useEffect(()=>setAllow(reverse),[reverse])
  useEffect(()=>{
    if(!busy) return
    const timer = setTimeout(()=>B(false), stage===1 ? 920 : 420)
    return ()=>clearTimeout(timer)
  },[busy,stage])
  function mixCards(split:boolean) {
    play('shuffle');step(1); B(true)
    setMix({type:split?'切牌':'洗牌',id:mix.id+1})
    P(split ? cut(pile) : shuffle())
  }
  function pick(i:number) {
    if (busy || picks.length===spread.slots.length) return
    const {remaining,pick} = draw(pile,i,spread.slots[picks.length],allow ? percent : 0)
    play('draw');P(remaining);D([...picks,pick]);B(true)
    if (picks.length+1 === spread.slots.length) step(3)
  }
  function reveal(i?:number) {
    if (busy || (i!==undefined && turned.includes(i))) return
    const next = i===undefined ? picks.map((_,j)=>j) : [...turned,i]
    play('turn'); T(next)
  }
  useEffect(()=>{
    if(stage!==3 || picks.length!==turned.length) return
    const timer = setTimeout(()=>{
      showResult(tarotRecord(question.trim() || spread.name,spread.name,picks))
      step(0);D([]);T([]);Q('')
    },860)
    return ()=>clearTimeout(timer)
  },[turned,picks,stage,question,spread])
  if(stage===0) return <div className="ritual">
    <div className="tarot-art">
      {[17,18,19].map((n,i)=><motion.div key={n} initial={{opacity:0,rotate:0}} animate={{opacity:1,rotate:(i-1)*18,y:i===1?-35:10}} transition={{duration:.65,delay:i*.09}}>
        <TarotCardFace card={deck[n]}/>
      </motion.div>)}
    </div>
    <div className="panel ritual-start">
      <div className="section-heading"><Spark size={24}/><h1>静心提问</h1><span/></div>
      <textarea maxLength={120} aria-label="塔罗问题" placeholder="写下心中的问题，或在心中默念…" value={question} onChange={e=>Q(e.target.value)}/>
      <div className="mt-5 mb-2">选择牌阵</div>
      <div className="grid grid-cols-2 gap-3 spreads">{spreads.map((s,i)=>
        <button key={s.name} className="spread" aria-label={s.name} aria-describedby={'spread-tip-'+i} aria-pressed={i===index} onClick={()=>choose(i)}>
          <Pattern index={i}/><span>{s.name}<small>{s.slots.length} 张</small></span>
          <span className="spread-tip" id={'spread-tip-'+i} role="tooltip">
            {s.tip}<small>{s.slots.join(' · ')}</small>
          </span>
        </button>)}</div>
      <div className="flex items-center justify-between my-5">允许逆位　<small className="mr-auto">概率 {allow ? percent : 0}%</small>
        <Toggle title="允许逆位" value={allow} onChange={setAllow}/></div>
      <button className="primary wide" onClick={()=>mixCards(false)}><Shuffle size={17}/>开始洗牌</button>
    </div>
  </div>
  return <div className="padded text-center relative h-full overflow-hidden">
    <button className="link absolute left-10 top-9" onClick={()=>{step(0);D([]);T([]);B(false)}}><ArrowLeft size={16}/>重新提问</button>
    <h1>{spread.name}</h1>
    <p className="muted mt-2 truncate mx-32">{question || '聆听内心的声音'}</p>
    {stage===1 ? <>
      <div className="shuffle" key={mix.id}>{Array.from({length:9},(_,i)=>
        <motion.div key={i} animate={{x:[0,(i%2 ? -1:1)*(mix.type==='洗牌' ? 100+i*10 : 90),i-4],rotate:[0,mix.type==='切牌'?0:(i-4)*8,i-4],y:[0,i%2?-18:18,-i]}}
          transition={{duration:.71,delay:i*.022}}><TarotCardFace/></motion.div>)}</div>
      <p className="gold mb-6">{busy ? mix.type+'中…' : mix.type+'完成，准备好后开始抽牌'}</p>
      <div className="flex justify-center gap-4">
        <button className="secondary" disabled={busy} onClick={()=>mixCards(false)}><Shuffle/>再次洗牌</button>
        <button className="secondary" disabled={busy} onClick={()=>mixCards(true)}><Scissors/>切牌</button>
        <button className="primary" disabled={busy} onClick={()=>step(2)}>开始抽牌<ArrowRight/></button>
      </div>
    </> : <LayoutGroup>
      <div className="slots" data-stage={stage}>
        {spread.slots.map((s,i)=><div key={s}>
          <button aria-label={'翻开'+s} disabled={!picks[i]||stage!==3||busy||turned.includes(i)} onClick={()=>reveal(i)}>
            {picks[i] ? <motion.div layoutId={picks[i].card.id} transition={{duration:.39}}><Flip card={picks[i].card} turned={turned.includes(i)} reversed={picks[i].reversed}/></motion.div> : <Spark/>}
          </button>
          <p className="mt-2">{s}</p>
        </div>)}
      </div>
      {stage===2 ? <>
        <p className="gold mt-5">请抽取第 {picks.length+1} 张牌 · {spread.slots[picks.length]}　{picks.length} / {spread.slots.length}</p>
        <div className="fan">{pile.slice(0,30).map((card,i)=>{
          const t = (i-14.5)/14.5
          return <motion.div key={card.id} layoutId={card.id}
            initial={{opacity:0}} animate={{opacity:1,rotate:t*16,x:t*364,y:t*t*47}}
            transition={{duration:.23}}>
            <TarotCardFace/>
            <button aria-label={'抽取第'+(i+1)+'张'} onClick={()=>pick(i)}/>
          </motion.div>
        })}</div>
      </> : <div className="mt-9">
        <p className="muted mb-5">{turned.length===picks.length?'正在解读牌阵…':'点击牌背逐张翻开，或一次揭示全部牌面'}</p>
        <button className="primary" disabled={busy || turned.length===picks.length} onClick={()=>reveal()}><RotateCw/>一键翻牌</button>
      </div>}
    </LayoutGroup>}
  </div>
}
export function TarotResult({record:r}:{record:Extract<Reading,{kind:'塔罗占卜'}>}) {
  const [active,A] = useState(0)
  return <>
    <div className="panel"><h2>{r.spread} · 牌阵综述</h2><p>{r.summary}</p></div>
    <div className="result-cards">{r.cards.map(({card,slot,reversed},i)=><button key={slot} onClick={()=>A(i)} aria-pressed={active===i}>
      <TarotCardFace card={card} reversed={reversed}/><span>{slot}</span></button>)}</div>
    <div className="panel"><CardText {...r.cards[active]}/></div>
  </>
}
export function Library() {
  const [filter,F] = useState('全部')
  const [query,Q] = useState('')
  const [card,C] = useState<TarotCard|null>(null)
  const [reversed,R] = useState(false)
  const list = deck.filter(c=>(filter==='全部'||filter===c.suit||filter===c.element) &&
    [c.nameEn,c.nameZh,c.code,...c.keywordsUpright,...c.keywordsReversed].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  return <div className="library scroll">
    <div className="flex items-center gap-2 mb-5">
      {['全部','大阿卡纳',...elements].map(f=><button key={f} className="chip" aria-pressed={f===filter} onClick={()=>F(f)}>{f}</button>)}
      <small>{list.length} 张</small>
      <label className="search ml-auto"><Search size={16}/><input aria-label="搜索牌典" placeholder="搜索牌名或关键词" value={query} onChange={e=>Q(e.target.value)}/></label>
    </div>
    <div className="grid grid-cols-6 gap-4">{list.map(c=>
      <button key={c.id} aria-label={c.nameZh} onClick={()=>{C(c);R(false)}}><TarotCardFace card={c}/></button>)}</div>
    {!list.length && <p className="quiet mt-10">没有匹配的牌，请更换关键词或筛选条件。</p>}
    {card && <div className="veil" onClick={()=>C(null)}><div role="dialog" className="panel detail" onClick={e=>e.stopPropagation()}>
      <button className="icon absolute right-4 top-4" aria-label="关闭牌义" onClick={()=>C(null)}><X/></button>
      <motion.button className="w-[187px] shrink-0" animate={{rotateY:[-90,0]}} key={card.id+reversed} aria-label="翻转卡牌" onClick={()=>R(!reversed)}>
        <TarotCardFace card={card} reversed={reversed}/>
      </motion.button>
      <div><CardText card={card} reversed={reversed}/><button className="link mt-6" onClick={()=>R(!reversed)}><RefreshCw size={14}/>查看{reversed?'正':'逆'}位释义</button></div>
    </div></div>}
  </div>
}
