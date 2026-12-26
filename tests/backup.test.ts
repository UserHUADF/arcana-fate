import { mkdtemp, readFile, readdir, rm, truncate, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it, onTestFinished } from 'vitest'
import { editHistory, newReadings } from '../src/domain/history'
import { coinRecord } from '../src/domain/record'
import { readBackup, writeBackup } from '../src/main/backup'
import { emptyArchive } from '../src/main/schema'
import { storage } from '../src/main/storage'

const early = { ...coinRecord('旧档案', Array(6).fill([3, 2, 3])), time: 10, favorite: true, ai: '原解读' }
const late = { ...coinRecord('新档案', Array(6).fill([2, 2, 3])), time: 20 }
const duplicate = { ...early, favorite: false, ai: '同编号的另一段解读' }

async function location() {
  const dir = await mkdtemp(join(tmpdir(), 'arcana-backup-'))
  onTestFinished(async () => { await rm(dir, { recursive: true, force: true }) })
  return { dir, file: join(dir, '备份.json'), live: join(dir, 'arcana.json') }
}

it('备份含盘面、收藏和解读，不包含接口、密钥或偏好，写入后可重新读取', async () => {
  const { file, live, dir } = await location()
  const archive = {
    ...emptyArchive(), history: [early, late], secret: Buffer.from('key').toString('base64'),
    provider: { baseURL: 'https://example.com', model: 'test' }
  }
  await writeFile(live, JSON.stringify(archive))
  await writeBackup(file, (await storage(live).load()).history)
  expect(JSON.parse(await readFile(file, 'utf8'))).toEqual({
    format: 'arcana-fate/readings', version: 1, history: [early, late]
  })
  expect(await readBackup(file)).toEqual([early, late])
  expect(await readBackup(live)).toEqual([early, late])
  expect((await readdir(dir)).sort()).toEqual(['arcana.json', '备份.json'])
})

it('原版档案可以直接读取，且没有重写文件', async () => {
  const { file } = await location()
  const source = await readFile(new URL('./fixtures/v1.1-archive.json', import.meta.url), 'utf8')
  await writeFile(file, '\uFEFF' + source)
  expect(await readBackup(file)).toEqual(JSON.parse(source).history)
  expect(await readFile(file, 'utf8')).toBe('\uFEFF' + source)
})

it('按时间合并，冲突时本机解读和收藏优先，重复导入不会增加记录', async () => {
  const { live } = await location()
  const db = storage(live)
  await db.save({ history: [early] })
  const incoming = [duplicate, late]
  expect(newReadings([early], incoming)).toEqual([late])
  const command = { action: 'merge', records: incoming } as const
  await db.changeHistory(command)
  await db.changeHistory(command)
  const result = (await storage(live).load()).history
  expect(result).toEqual([late, early])
  expect(editHistory(result, command)).toBe(result)
})

it('有一条无效记录时整批拒绝，主进程再次校验且原件未改变', async () => {
  const { live, file } = await location()
  const db = storage(live)
  await db.save({ history: [early] })
  const original = await readFile(live, 'utf8')
  const records = [late, { ...early, time: 9e15 }]
  await writeFile(file, JSON.stringify({ format: 'arcana-fate/readings', version: 1, history: records }))
  await expect(readBackup(file)).rejects.toThrow('未导入任何档案')
  await expect(db.changeHistory({ action: 'merge', records })).rejects.toThrow('记录时间')
  await expect(db.changeHistory({ action: 'merge', records: [late, late] })).rejects.toThrow('重复')
  expect(await readFile(live, 'utf8')).toBe(original)
})

it('保护本机文件并拒绝非 JSON 文件、过新版本、错误格式和超大文件', async () => {
  const { file, live } = await location()
  await writeFile(live, '原件')
  await expect(writeBackup(live, [early])).rejects.toThrow('避免覆盖')
  expect(await readFile(live, 'utf8')).toBe('原件')
  await expect(writeBackup(file + '.txt', [early])).rejects.toThrow('.json')
  await expect(readBackup(file)).rejects.toThrow('无法打开')
  for (const value of ['{', '{"history":[]}', '{"format":"arcana-fate/readings","version":2,"history":[]}']) {
    await writeFile(file, value)
    await expect(readBackup(file)).rejects.toThrow('未导入')
  }
  await truncate(file, 64 * 1024 * 1024 + 1)
  await expect(readBackup(file)).rejects.toThrow('64 MB')
})
