// 本应用的作者是 Finn。
import { createRoot } from 'react-dom/client'
import { useEffect, useState } from 'react'
import { Archive, BookOpen, CalendarDays, Compass, GalleryHorizontalEnd, Layers, Moon, Orbit, Settings2, Sun, Volume2, VolumeX, ArrowLeft, Coins } from 'lucide-react'
import { useApp, go, prefer, init, pages, type Page } from './state'
import { almanac } from './engine/calendar'
import { BirthForm, Chart, CoinRitual, HexResult, Today } from './components/Eastern'
import { Library, Tarot, TarotResult } from './components/Tarot'
import { Seal, Spark } from './components/Art'
import { Actions, ArchivePage, Settings } from './components/Archive'
import './style.css'

const root = document.getElementById('root')!
root.dataset.platform = window.api.platform
function fit() {
  const scale = Math.min(innerWidth / 1140, innerHeight / 660)
  root.style.zoom = String(scale)
  root.style.setProperty('--reserved', (window.api.platform==='darwin'?76:138)/scale+'px')
}
fit()
window.addEventListener('resize', fit)

const groups = [
  {name:'东方命理',icon:Compass,tabs:pages.slice(0,3)},
  {name:'塔罗占卜',icon:GalleryHorizontalEnd,tabs:pages.slice(3,5)},
  {name:'占卜档案',icon:Archive,tabs:[pages[5]]},
  {name:'设置',icon:Settings2,tabs:[pages[6]]}
]
const icons = [Orbit,Coins,CalendarDays,Layers,BookOpen,Archive,Settings2]

function DateSeal() {
  const [a,set] = useState(()=>almanac(new Date()))
  useEffect(()=>{
    const t = setInterval(()=>set(almanac(new Date())),60000)
    return ()=>clearInterval(t)
  },[])
  return <button className="side-date" onClick={()=>go('今日黄历')}>
    <div className="rule"><Spark size={16}/></div>
    <div>{a.solar.replaceAll('-',' . ')}</div>
    <small>{a.lunar.slice(5)}　{a.week}</small>
  </button>
}

function Content({page}:{page:Page}) {
  const result = useApp(s=>s.result)
  if(result) return <div className="scroll reading" key={result.id}>
    <div className="flex items-center gap-5">
      <button className="link shrink-0" onClick={()=>go(page)}><ArrowLeft size={16}/>返回</button>
      <h1 className="truncate" title={result.title}>{result.title}</h1>
    </div>
    <Actions record={result}/>
    {result.kind==='八字排盘'?<Chart record={result}/>:result.kind==='六爻起卦'?<HexResult record={result}/>:<TarotResult record={result}/>}
  </div>
  switch(page) {
    case '八字排盘': return <BirthForm/>
    case '六爻起卦': return <CoinRitual/>
    case '今日黄历': return <Today/>
    case '仪式占卜': return <Tarot/>
    case '78张牌典': return <Library/>
    case '占卜档案': return <ArchivePage/>
    case '设置': return <Settings/>
  }
}
function App() {
  const {theme,sound,page,notice} = useApp()
  const group = groups.find(g=>g.tabs.includes(page))!
  const paper = theme==='paper'

  return <div className="app" data-theme={theme}>
    {notice && <div className="notice" role="status">{notice}</div>}
    <header><Spark size={17}/>星宿秘境 <span>·</span> <span>Arcana &amp; Fate</span>
      <button className="icon ml-auto" aria-label="音效" title={sound?'关闭音效':'开启音效'} aria-pressed={sound} onClick={()=>prefer({sound:!sound})}>
        {sound?<Volume2/>:<VolumeX/>}
      </button>
      <i/>
      <button className="icon" aria-label="切换主题" title={paper?'暗夜星盘':'羊皮纸典藏'} onClick={()=>prefer({theme:paper?'night':'paper'})}>
        {paper?<Moon/>:<Sun/>}
      </button>
    </header>
    <div className="flex">
      <aside>
        <Seal/><div className="brand">星宿秘境</div><div className="english">ARCANA &amp; FATE</div>
        <div className="rule"><Spark size={16}/></div>
        <nav>{groups.map(g=><button key={g.name} onClick={()=>go(g.tabs[0])} aria-current={group===g}>
          <g.icon/><span>{g.name}</span>{g===group && <Spark size={15}/>}</button>)}</nav>
        <DateSeal/>
      </aside>
      <main>
        <div className="sky"/>
        <div className="dust">{Array.from({length:54},(_,i)=><i key={i} style={{left:(i*67%99)+'%',top:(i*i*29%97)+'%',animationDelay:-(i%11)*.61+'s'}}/>)}</div>
        <div className="tabs">
          {group.tabs.map(t=>{
            const Icon = icons[pages.indexOf(t)]
            return <button key={t} aria-current={page===t} onClick={()=>go(t)}><Icon/>{t}</button>
          })}
          <div className="rule ml-auto"><Spark size={15}/></div>
        </div>
        <section><Content page={page}/></section>
        <footer>本应用的解读仅供参考，请结合实际情况独立判断。</footer>
      </main>
    </div>
  </div>
}
void init().then(()=>createRoot(root).render(<App/>))
