import { useEffect, useRef, useState } from 'react'
import { Bookmark, BookmarkCheck, Download, Search, Sparkles, Star, Trash2, X } from 'lucide-react'
import { go, message, notify, prefer, replaceHistory, save, update, useApp } from '../state'
import { memento, promptFor } from '../engine/memento'
import type { Reading } from '../engine/record'
import { Toggle } from './Tarot'
import { Spark } from './Art'

function Export({record}:{record:Reading}) {
  const [busy,B]=useState(false)
  return <button className="chip" disabled={busy} onClick={async()=>{
    B(true)
    try { if(await memento(record)) notify('PNG 纪念卡已保存') }
    catch(e) { notify(message(e)) }
    finally { B(false) }
  }}><Download size={15}/>导出纪念图</button>
}

export function Actions({record:r}:{record:Reading}) {
  const saved=useApp(s=>s.history.some(h=>h.id===r.id))
  const config=useApp(s=>s.ai)
  const [text,T]=useState(r.ai || '')
  const [busy,B]=useState(false)
  const [info,I]=useState('')
  const stop=useRef<(()=>void)|undefined>(undefined)
  useEffect(()=>()=>stop.current?.(),[])
  async function interpret() {
    if(!config.model) { I('请先在「设置」中保存 AI 接口和模型。本地解读无需联网。');return }
    T(''); I(''); B(true)
    let response=''
    let closed=false
    const off=window.api.onToken(token=>{response+=token;T(response)})
    stop.current=()=>{closed=true;off();void window.api.cancel()}
    try {
      await window.api.interpret(promptFor(r))
      if(closed) return
      const entry={...r,ai:response}
      update({result:entry})
      const archived=useApp.getState().history.find(h=>h.id===r.id)
      if(archived) await save({...archived,ai:response})
    } catch(e) { I(message(e)) }
    finally {off();stop.current=undefined;B(false)}
  }
  return <>
    <div className="actions flex gap-3">
      <button className="chip" disabled={saved} onClick={()=>void save(r)}>
        {saved?<BookmarkCheck size={15}/>:<Bookmark size={15}/>}{saved?'已存入档案':'保存到档案'}
      </button>
      <Export record={r}/>
      {busy ? <button className="chip ml-auto" onClick={()=>window.api.cancel()}><X size={14}/>停止解读</button> :
        <button className="chip ml-auto" onClick={interpret} title="仅在点击后向配置的接口发送所问事项和盘面信息"><Sparkles size={15}/>{r.kind==='塔罗占卜'?'AI 深度串牌解盘':'AI 深度解盘'}</button>}
    </div>
    {info && <p className="panel">{info}</p>}
    {(text||busy) && <div className="panel"><h2>AI 解读</h2><p className="whitespace-pre-wrap">{text||'正在连接…'}{busy && ' ▍'}</p></div>}
  </>
}
export function ArchivePage() {
  const history=useApp(s=>s.history)
  const [q,Q]=useState('')
  const [favorite,F]=useState(false)
  const [remove,R]=useState('')
  const list=history.filter(h=>(!favorite||h.favorite) && (!q.trim() ||
    (h.title+' '+promptFor(h)+' '+new Date(h.time).toLocaleDateString('zh-CN')).toLowerCase().includes(q.trim().toLowerCase())))
  return <div className="scroll">
    <div className="flex gap-4 items-center mb-5">
      <label className="search"><Search size={16}/><input aria-label="搜索档案" value={q} placeholder="搜索称呼、问题、牌名或卦名" onChange={e=>Q(e.target.value)}/></label>
      <button className="chip" aria-pressed={favorite} onClick={()=>F(!favorite)}><Star size={15}/>只看收藏</button>
      <small className="ml-auto">共 {list.length} 份档案</small>
    </div>
    {!list.length && <div className="panel text-center py-16"><Spark size={28}/><h2 className="mt-4">{history.length?'没有匹配的档案':'尚未留下占卜记录'}</h2>
      <p className="muted">{history.length?'试试其他关键词或取消筛选。':'完成排盘、起卦或塔罗占卜后，可在这里回看。'}</p></div>}
    {list.map(r=><div className="panel archive-row" key={r.id}>
      <button className="icon" aria-label={r.favorite?'取消收藏':'收藏'} onClick={()=>void save({...r,favorite:!r.favorite})}>
        <Star color={r.favorite?'var(--gold)':undefined} fill={r.favorite?'var(--gold)':'none'}/>
      </button>
      <button className="text-left flex-1 min-w-0" onClick={()=>update({result:r})}>
        <h3 className="truncate" title={r.title}>{r.title}</h3>
        <small>{r.kind}　·　{new Date(r.time).toLocaleString('zh-CN',{hour12:false})}</small>
      </button>
      {remove===r.id ? <>
        <button className="chip" onClick={()=>R('')}>取消</button>
        <button className="chip danger" onClick={()=>{void replaceHistory(history.filter(h=>h.id!==r.id));R('')}}>确认删除</button>
      </> : <>
        <Export record={r}/>
        <button className="icon" aria-label="删除档案" onClick={()=>R(r.id)}><Trash2/></button>
      </>}
    </div>)}
  </div>
}

export function Settings() {
  const {ai,reverse,percent,sound,auto,history}=useApp()
  const [baseURL,U]=useState(ai.baseURL)
  const [model,M]=useState(ai.model)
  const [key,K]=useState('')
  const [status,S]=useState('')
  const [busy,B]=useState(false)
  const [clear,C]=useState(false)
  const [reset,R]=useState(false)
  async function configure(action:'test'|'save'|'reset') {
    const provider={baseURL:baseURL.trim(),model:model.trim()}
    B(true);S(action==='test'?'正在测试流式连接…':'')
    try {
      if(action==='test') {await window.api.testAI(provider,key.trim()); S('连接成功，已收到流式响应')}
      else {
        const next=action==='save' ? await window.api.saveAI(provider,key.trim()) : await window.api.clearAI()
        update({ai:next})
        U(next.baseURL); M(next.model); K('');R(false)
        S(action==='reset'?'接口与密钥已清除':'配置已保存')
      }
    } catch(e) { S(message(e)) }
    finally { B(false) }
  }
  return <div className="padded settings-grid">
    <div className="panel">
      <h2>AI 深度解盘</h2>
      <p className="muted text-xs">可选的 OpenAI 兼容接口。仅在点击测试或解读时联网。解读会发送问题和盘面，八字不发送称呼。</p>
      <label>接口地址<input spellCheck={false} value={baseURL} onChange={e=>U(e.target.value)} placeholder="https://api.openai.com/v1"/></label>
      <label>模型名称<input value={model} onChange={e=>M(e.target.value)} placeholder="填写服务商提供的模型 ID"/></label>
      <label>API Key<input type="password" autoComplete="off" value={key} onChange={e=>K(e.target.value)} placeholder={ai.hasKey?'已设置，留空保留原密钥':'输入密钥，本机免密服务可留空'}/></label>
      <small className={ai.secure?'':'danger'}>{ai.secure?'密钥由系统加密保管':'系统加密不可用，新密钥仅在本次会话有效'}</small>
      <div className="flex items-center gap-3 mt-4">
        <button className="primary" onClick={()=>configure('save')} disabled={busy}>保存配置</button>
        <button className="secondary" onClick={()=>configure('test')} disabled={busy}>测试连接</button>
        {(ai.baseURL||ai.hasKey) && <button className="link text-xs ml-auto" onClick={()=>reset?configure('reset'):R(true)} disabled={busy}>{reset?'确认清除':'清除配置'}</button>}
      </div>
      <p role="status" className="gold text-xs mt-3">{status}</p>
    </div>
    <div className="space-y-4">
      <div className="panel">
        <h2>占卜偏好</h2>
        <div className="setting">默认允许逆位<Toggle title="默认允许逆位" value={reverse} onChange={reverse=>prefer({reverse})}/></div>
        <label>逆位概率 <b className="float-right">{percent}%</b>
          <input aria-label="逆位概率" type="range" min="0" max="100" value={percent} disabled={!reverse} onChange={e=>prefer({percent:+e.target.value})}/>
        </label>
        <div className="setting">仪式音效<Toggle title="仪式音效" value={sound} onChange={sound=>prefer({sound})}/></div>
        <div className="setting">自动存入档案<Toggle title="自动存入档案" value={auto} onChange={auto=>prefer({auto})}/></div>
      </div>
      <div className="panel">
        <h2>本地数据</h2>
        <p className="muted text-xs mb-4">{clear?'将永久清除所有占卜记录和收藏，无法撤销。':'本机共有 '+history.length+' 份档案。清除档案会同时清除收藏。'}</p>
        <div className="flex gap-3">
          <button className="chip danger" disabled={!history.length} onClick={async()=>{
            if(!clear) { C(true); return }
            if(await replaceHistory([])) { C(false);notify('本地档案已清除') }
          }}><Trash2 size={14}/>{clear?'确认清除全部':'清除档案'}</button>
          {clear && <button className="chip" onClick={()=>C(false)}>取消</button>}
          {!clear && <button className="link ml-auto text-xs" onClick={()=>go('占卜档案')}>查看档案</button>}
        </div>
      </div>
    </div>
  </div>
}
