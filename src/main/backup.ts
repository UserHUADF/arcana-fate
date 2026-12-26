import { open } from 'node:fs/promises'
import { basename, extname } from 'node:path'
import type { Reading } from '../domain/record'
import { assertHistory } from '../domain/validation'
import { writeAtomic } from './files'
import { parseArchive } from './schema'

const format = 'arcana-fate/readings'
const maxBytes = 64 * 1024 * 1024

export async function writeBackup(file: string, history: Reading[]) {
  if (extname(file).toLowerCase() !== '.json') throw new Error('请将备份保存为 .json 文件')
  if (basename(file).toLowerCase() === 'arcana.json') throw new Error('请另取文件名，避免覆盖本机档案')
  // Only include readings. Connection details and preferences belong to the original installation.
  const data = JSON.stringify({ format, version: 1, history })
  if (Buffer.byteLength(data) > maxBytes) throw new Error('备份超过 64 MB，请在退出应用后单独复制本机档案')
  try {
    await writeAtomic(file, data)
  } catch {
    throw new Error('未能保存备份，请检查磁盘空间与目录权限')
  }
}

export async function readBackup(file: string): Promise<Reading[]> {
  const handle = await open(file, 'r').catch(() => { throw new Error('无法打开备份文件，请检查读取权限') })
  let data: string
  try {
    const stats = await handle.stat()
    if (!stats.isFile() || stats.size > maxBytes) throw new Error('请选取不超过 64 MB 的 JSON 备份')
    data = await handle.readFile('utf8')
  } finally {
    await handle.close()
  }
  try {
    const value = JSON.parse(data.replace(/^\uFEFF/, ''))
    if (value?.format === undefined) return parseArchive(value).history
    if (value.format !== format || value.version !== 1) throw new Error()
    assertHistory(value.history)
    return value.history
  } catch {
    throw new Error('文件格式、版本或记录有误，未导入任何档案')
  }
}
