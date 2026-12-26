import type { Reading } from '../../../domain/record'
import { sections } from '../../../domain/reading'
import type { Theme } from '../../../shared/api'
import night from '../assets/river-night.png'
import paper from '../assets/river-paper.png'

const palettes = {
  night: { artwork: night, page: '#0c192b', title: '#ffebc0', accent: '#e0bc7e', text: '#dde6ec' },
  paper: { artwork: paper, page: '#fbf1da', title: '#38271d', accent: '#934128', text: '#37302c' }
}

const serif = '"Songti SC", STSong, SimSun, Georgia, serif'
const sans = '"PingFang SC", "Microsoft YaHei", sans-serif'
const width = 720
const left = 58

interface Row {
  text: string
  y: number
  font: string
  color: string
  center: boolean
}

function layout(record: Reading, theme: Theme, context: CanvasRenderingContext2D) {
  const { title, accent, text } = palettes[theme]
  const rows: Row[] = []
  let y = 142
  function write(value: string, font: string, color: string, height: number, center = false) {
    context.font = font
    let current = ''
    function append() {
      rows.push({ text: current, y, font, color, center })
      y += height
      current = ''
    }
    for (const character of value.replaceAll(/[\r\n]/g, ' ')) {
      if (context.measureText(current + character).width > width - 2 * left) append()
      current += character
    }
    if (current) append()
  }

  write(record.title, 'bold 27px ' + serif, title, 41, true)
  y += 13
  for (const [label, ...body] of sections(record)) {
    write(label, 'bold 21px ' + serif, accent, 35)
    for (const paragraph of body) write(paragraph, '16px ' + sans, text, 29)
    y += 22
  }
  return { height: y + 290, rows }
}

export async function memento(record: Reading, theme: Theme) {
  const image = new Image()
  const { artwork, page, accent } = palettes[theme]
  image.src = artwork
  await image.decode()
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  if (!context) throw new Error('无法创建纪念卡，请稍后重试')
  const { height, rows } = layout(record, theme, context)
  if (height > 8192) throw new Error('这份档案的内容超出单张纪念图的高度限制')
  canvas.width = width * 2
  canvas.height = height * 2
  context.scale(2, 2)
  context.fillStyle = page
  context.fillRect(0, 0, width, height)

  // Crop from the foot of the illustration, retaining the boat at both scales.
  const band = 440
  const crop = image.naturalWidth * band / width
  context.drawImage(image, 0, image.naturalHeight - crop, image.naturalWidth, crop, 0, height - band, width, band)
  const fade = context.createLinearGradient(0, height - band, 0, height)
  fade.addColorStop(0, page)
  fade.addColorStop(.35, page + 'f2')
  fade.addColorStop(.7, page + '14')
  context.fillStyle = fade
  context.fillRect(0, height - band, width, band)
  context.strokeStyle = accent + '92'
  context.strokeRect(20, 20, width - 40, height - 40)
  context.fillStyle = accent
  context.textAlign = 'center'
  context.font = 'bold 20px ' + serif
  context.fillText('✦　星 宿 秘 境　✦', width / 2, 62)
  context.font = '14px ' + serif
  context.fillText(record.kind + '　 /　' + new Date(record.time).toLocaleDateString('zh-CN'), width / 2, 90)
  for (const row of rows) {
    context.fillStyle = row.color
    context.font = row.font
    context.textAlign = row.center ? 'center' : 'left'
    context.fillText(row.text, row.center ? width / 2 : left, row.y)
  }
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('图片生成失败')
  return window.api.savePNG(new Uint8Array(await blob.arrayBuffer()))
}
