import { deflateSync, crc32 } from 'node:zlib'
import { writeFileSync, mkdirSync } from 'node:fs'

mkdirSync('build', {recursive: true})
const u32 = n => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b }
const chunk = (key, bytes) => {
  const data = Buffer.concat([Buffer.from(key), bytes])
  return Buffer.concat([u32(bytes.length), data, u32(crc32(data))])
}
function render(n) {
  const rows = Buffer.alloc(n * (4 * n + 1))
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const rgba = [0,0,0,0]
    for (let a = 0; a < 4; a++) {
      const x = 2 * (i + .25 + (a % 2) / 2) / n - 1
      const y = 2 * (j + .25 + Math.floor(a / 2) / 2) / n - 1
      if (Math.hypot(Math.max(0,Math.abs(x)-.53),Math.max(0,Math.abs(y)-.53)) > .41) continue
      const r = Math.hypot(x,y), t = Math.atan2(y,x)
      const ray = Math.pow(Math.abs(Math.cos(4*t)),8)
      const star = r < .174 + (.50 + .12 * Math.cos(4*t)) * ray && r > .11
      const ring = Math.abs(r - .59) < .018 || Math.abs(r - .69) < .009
      const gold = star || ring || r < .063 || Math.abs(r-.69) < .06 && ray > .95
      const d = star && Math.sin(8*t) > 0 ? .75 : 1
      const rgb = gold ? [255*d, (212-40*y)*d, (142-55*y)*d] : [12+22*(1-r),17+28*(1-r),34+49*(1-r)]
      for(let k=0;k<3;k++) rgba[k] += rgb[k]
      rgba[3]++
    }
    const p = j * (n*4+1) + 1 + i*4
    for(let k=0;k<3;k++) rows[p+k] = Math.round(rgba[k]/(rgba[3] || 1))
    rows[p+3] = Math.round(255*rgba[3]/4)
  }
  return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([u32(n),u32(n),Buffer.from([8,6,0,0,0])])),
    chunk('IDAT',deflateSync(rows)),chunk('IEND',Buffer.alloc(0))])
}
const sizes = [16,32,48,64,128,256,512,1024]
const png = sizes.map(render)
writeFileSync('build/icon.png',png[7])
const types = ['icp4','icp5',null,'icp6','ic07','ic08','ic09','ic10']
const body = Buffer.concat(png.flatMap((p,i) => types[i] ? [Buffer.from(types[i]),u32(p.length+8),p] : []))
writeFileSync('build/icon.icns',Buffer.concat([Buffer.from('icns'),u32(body.length+8),body]))
const files = png.slice(0,6)
let offset = 6+16*files.length
const dir = files.map((p,i) => {
  const b = Buffer.from([sizes[i]%256,sizes[i]%256,0,0,1,0,32,0,0,0,0,0,0,0,0,0])
  b.writeUInt32LE(p.length,8)
  b.writeUInt32LE(offset,12)
  offset += p.length
  return b
})
writeFileSync('build/icon.ico',Buffer.concat([Buffer.from([0,0,1,0,files.length,0]),...dir,...files]))
