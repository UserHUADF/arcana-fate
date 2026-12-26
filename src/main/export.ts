import { extname } from 'node:path'
import { writeAtomic } from './files'

const maxFileBytes = 32 * 1024 * 1024
const maxPixels = 32 * 1024 * 1024

export function assertPNG(value: unknown): asserts value is Uint8Array {
  if (!(value instanceof Uint8Array) || value.byteLength < 58 || value.byteLength > maxFileBytes) {
    throw new Error('无效的 PNG 或文件超过 32 MB')
  }
  const image = Buffer.from(value.buffer, value.byteOffset, value.byteLength)
  const width = image.readUInt32BE(16)
  const height = image.readUInt32BE(20)
  if (image.subarray(0, 16).toString('hex') !== '89504e470d0a1a0a0000000d49484452' ||
      !width || !height || width > 16384 || height > 16384 || width * height > maxPixels ||
      image.subarray(-12).toString('hex') !== '0000000049454e44ae426082') {
    throw new Error('无效的 PNG 图片')
  }

  // The renderer exports canvas PNGs. Require complete chunks with image data before IEND.
  let offset = 33
  let hasPixels = false
  const end = image.length - 12
  while (offset + 12 <= end) {
    const length = image.readUInt32BE(offset)
    const type = image.toString('latin1', offset + 4, offset + 8)
    if (type === 'IEND' || type === 'IHDR') throw new Error('无效的 PNG 图片')
    if (type === 'IDAT' && length > 0) hasPixels = true
    offset += length + 12
  }
  if (offset !== end || !hasPixels) throw new Error('PNG 图片不完整')
}

export async function savePNG(bytes: Uint8Array, chooseFile: () => Promise<string | undefined>) {
  assertPNG(bytes)
  const file = await chooseFile()
  if (!file) return false
  if (extname(file).toLowerCase() !== '.png') throw new Error('请将纪念图保存为 .png 文件')
  try {
    await writeAtomic(file, bytes)
    return true
  } catch {
    throw new Error('纪念图保存失败，请检查目录权限或选择其他位置')
  }
}
