import type { Reading } from './record'
import landscape from '../night.png'

function sections(r:Reading):string[][] {
  if(r.kind==='八字排盘') {
    const a = r.data
    return [
      ['四柱命盘',r.birth.gender+'　'+a.solar+'　'+a.lunar+'　属'+a.animal+'　'+a.sign,
        a.pillars.map(p=>p.label+' '+p.text).join('　')],
      ['五行与日主',a.distribution.map(d=>d.element+' '+d.percent+'%').join('　'),
        a.pillars[2].text[0]+a.master+'日主'+a.strength+'，喜用参考 '+a.useful.join('、')+'。'],
      ['八步大运',a.start,a.luck.map(d=>d.age+'岁 '+d.text).join('　')],...a.notes
    ]
  }
  if(r.kind==='六爻起卦') return [
    ['六爻 · 自下而上',r.data.lines.map(l=>l.label+' '+l.value+(l.moving?'动':'')).join('　')],
    ...[r.data.original,r.data.changed].map((h,i)=>[(i?'变卦':'本卦')+' · '+h.name+'　'+h.fortune,
      h.upper+'上'+h.lower+'下　'+h.judgment,h.image,h.meaning])
  ]
  return [[r.spread+' · 牌阵综述',r.summary],...r.cards.map(({card:c,reversed,slot})=>[
    slot+' · '+c.nameZh+'　'+(reversed?'逆位':'正位'),reversed?c.meaningReversed:c.meaningUpright,c.advice])]
}

export function readingText(r:Reading) {
  return [r.kind,...sections(r).map(row=>row.join(' '))].join('\n')
}

export function promptFor(r:Reading) {
  const question = r.kind==='八字排盘' || (r.kind==='塔罗占卜' && r.title===r.spread) ? '' : r.title.trim()
  return (question ? '【提问】'+question+'\n' : '')+'【盘面】\n'+readingText(r)
}

export async function memento(r:Reading) {
  const canvas=document.createElement('canvas')
  const c=canvas.getContext('2d')!
  const scene = new Image()
  scene.src=landscape
  await scene.decode()
  const serif='"Songti SC",SimSun,Georgia,serif'
  const gold='#e7c481', ivory='#fff0cd'
  const lines:{text:string,y:number,font:string,color:string,center:boolean}[]=[]
  let y=162
  function write(text:string,font:string,color:string,height:number,center=false) {
    c.font=font
    let line=''
    function flush() { lines.push({text:line,y,font,color,center});y+=height;line='' }
    for(const ch of text.replaceAll('\n',' ')) {
      if(c.measureText(line+ch).width>598) flush()
      line+=ch
    }
    if(line) flush()
  }
  write(r.title,'bold 28px '+serif,ivory,41,true)
  y+=15
  for(const [label,...body] of sections(r)) {
    write(label,'bold 20px '+serif,gold,35)
    for(const text of body) write(text,'16px "PingFang SC","Microsoft YaHei",sans-serif','#e1e4eb',28)
    y+=22
  }
  const h=y+166
  canvas.width=1440;canvas.height=h*2
  c.scale(2,2)
  c.fillStyle='#0b1323'
  c.fillRect(0,0,720,h)
  c.drawImage(scene,0,h-480,720,480)
  const shade=c.createLinearGradient(0,h-480,0,h)
  shade.addColorStop(0,'#0b1323');shade.addColorStop(.56,'#0b1323e5');shade.addColorStop(1,'#0b132311')
  c.fillStyle=shade;c.fillRect(0,h-480,720,480)
  for(let i=1;i<225;i++) {
    c.fillStyle=i%3?'#e7c48140':'#ffecbc80'
    c.fillRect((i*319)%720,(i*i*29)%h,i%2+1,1.4)
  }
  c.strokeStyle='#d4af6ab0'
  for(const n of [18,24]) c.strokeRect(n,n,720-2*n,h-2*n)
  for(const x of [24,696]) for(const top of [24,h-24]) {
    c.beginPath();c.arc(x,top,5,0,2*Math.PI);c.fillStyle=gold;c.fill()
  }
  c.textAlign='center';c.fillStyle=gold;c.font='bold 21px '+serif
  c.fillText('✦　星 宿 秘 境　✦',360,68)
  c.font='14px '+serif
  c.fillText('ARCANA  &  FATE     /     '+r.kind+'     /     '+new Date(r.time).toLocaleDateString('zh-CN'),360,97)
  c.fillRect(254,120,212,1)
  for(const l of lines) {
    c.fillStyle=l.color;c.font=l.font;c.textAlign=l.center?'center':'left'
    c.fillText(l.text,l.center?360:61,l.y)
  }
  c.fillStyle=gold;c.font='15px '+serif;c.textAlign='center';c.fillText('✧　留此一刻，观照本心　✧',360,y+7)
  const blob = await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/png'))
  if(!blob) throw new Error('图片生成失败')
  return window.api.savePNG(new Uint8Array(await blob.arrayBuffer()))
}
