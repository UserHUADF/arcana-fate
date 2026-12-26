import { mkdir, mkdtemp, readFile, readdir, rm, rmdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it, onTestFinished } from 'vitest'
import { deck } from '../src/domain/data/tarot-deck'
import { birthRecord, coinRecord, tarotRecord } from '../src/domain/record'
import { parseArchive, parseHistoryEdit, parsePreferences, schemaVersion } from '../src/main/schema'
import { storage } from '../src/main/storage'
import { defaults } from '../src/shared/api'

const provider = { baseURL: 'http://localhost:7171/v1', model: 'fixture' }
const secret = Buffer.from('encrypted-fixture').toString('base64')
const legacy = { prefs: { ...defaults, sound: false }, history: [], provider, secret }

async function fixture(contents?: string) {
  const dir = await mkdtemp(join(tmpdir(), 'arcana-persistence-'))
  const file = join(dir, 'arcana.json')
  onTestFinished(async () => {
    await rm(file, { force: true })
    await rmdir(dir)
  })
  if (contents !== undefined) await writeFile(file, contents)
  return { db: storage(file), dir, file }
}

it('首次读取无版本旧档不改动文件，保存时保留全部盘面和已加密的密钥', async () => {
  const history = [
    birthRecord({ name: '访客', gender: '女', lunar: true, year: 2023, month: -2, day: 1, hour: 8, minute: 0 }),
    coinRecord('未来一周如何安排？', Array(6).fill([2, 2, 3])),
    { ...tarotRecord('每日指引', '每日指引', [{ slot: '核心启示', reversed: true, card: deck[0] }]),
      ai: '旧版解读', favorite: true }
  ]
  const old = { ...legacy, history }
  const original = JSON.stringify(old, null, 2)
  const { db, file } = await fixture(original)
  const first = await db.load()
  expect(first).toEqual({ ...old, schemaVersion })
  expect(await readFile(file, 'utf8')).toBe(original)
  const prefs = { ...first.prefs, auto: false }
  await db.save({ prefs })
  expect(JSON.parse(await readFile(file, 'utf8'))).toEqual({ ...old, prefs, schemaVersion })
  await db.save({ provider: { model: '', baseURL: '' }, secret: undefined })
  expect(await storage(file).load()).not.toHaveProperty('secret')
})

it.each([
  ['过新的文件版本', { schemaVersion: schemaVersion + 1 }],
  ['非法的版本号', { schemaVersion: null }],
  ['异常偏好', { prefs: { ...defaults, percent: 101 } }],
  ['异常接口', { provider: { model: 100 } }],
  ['无效的密文', { secret: 'not-base64' }],
  ['密钥缺少服务地址', { provider: { model: '', baseURL: '' } }],
  ['空牌阵', { history: [{ kind: '塔罗占卜', cards: [] }] }]
])('%s 会阻止本次会话继续写入，原文件不变', async (_, patch) => {
  const contents = JSON.stringify({ ...legacy, ...patch })
  const { db, file, dir } = await fixture(contents)
  await expect(db.load()).rejects.toThrow('保护原文件')
  await expect(db.save({ history: [] })).rejects.toThrow('保护原文件')
  await expect(db.save({ prefs: defaults })).rejects.toThrow('保护原文件')
  expect(await readFile(file, 'utf8')).toBe(contents)
  expect(await readdir(dir)).toEqual(['arcana.json'])
})

it('偏好与接口只使用声明过的字段，拒绝无效偏好', () => {
  const data = parseArchive({
    ...legacy,
    prefs: { ...defaults, notice: '不允许注入状态' },
    provider: { ...provider, key: '不允许返回明文' }
  })
  expect(data.prefs).toEqual(defaults)
  expect(data.provider).toEqual(provider)
  for (const patch of [{ sound: 'yes' }, { auto: 1 }, { theme: '' }, { reverse: null }, { percent: 2.5 }]) {
    expect(() => parsePreferences({ ...defaults, ...patch })).toThrow('偏好设置')
  }
})

it('排队写入时一次校验失败不影响后续更改，读取和退出都等待此前提交', async () => {
  const { db, file } = await fixture()
  const prefs = { ...defaults, auto: false }
  const write = db.save({ prefs })
  const invalid = db.save({ prefs: { ...defaults, percent: -1 } })
  const last = db.save({ provider })
  const reload = db.load()
  await db.flush()
  await expect(invalid).rejects.toThrow('偏好设置')
  await Promise.all([write, last])
  const expected = { schemaVersion, prefs, history: [], provider }
  expect(await reload).toEqual(expected)
  expect(JSON.parse(await readFile(file, 'utf8'))).toEqual(expected)
})

it('原子替换失败会清理临时文件，重试从已确认的状态继续', async () => {
  const { db, file, dir } = await fixture()
  await db.load()
  // 用目录占据目标文件路径，确保临时文件已写完、重命名必然失败。
  await mkdir(file)
  try {
    await expect(db.save({ prefs: { ...defaults, sound: false } })).rejects.toThrow('未保存')
    expect(await readdir(dir)).toEqual(['arcana.json'])
    expect((await db.load()).prefs.sound).toBe(true)
  } finally {
    await rmdir(file)
  }
  await db.save({ provider })
  expect((await storage(file).load()).prefs).toEqual(defaults)
})

it('损坏的档案须显式重新读取才能恢复写入', async () => {
  const { db, file } = await fixture('{')
  await expect(db.load()).rejects.toThrow('保护原文件')
  await expect(db.load(true)).rejects.toThrow('保护原文件')
  await writeFile(file, JSON.stringify(legacy))
  await expect(db.save({ prefs: defaults })).rejects.toThrow('保护原文件')
  await expect(db.load()).rejects.toThrow('保护原文件')
  expect((await db.load(true)).provider).toEqual(provider)
  await db.save({ prefs: defaults })
  expect((await storage(file).load()).secret).toEqual(secret)
})

it('只接收最小档案命令，校验内容并串行写入，不复活已删除的记录', async () => {
  const { db, file } = await fixture(JSON.stringify(legacy))
  const a = coinRecord('第一份', Array(6).fill([2, 2, 2]))
  const b = coinRecord('第二份', Array(6).fill([2, 2, 3]))
  for (const edit of [null, { action: 'unknown' }, { action: 'remove' },
    { action: 'save', record: { ...a, tosses: [] } },
    { action: 'change', id: a.id, patch: { favorite: 1 } },
    { action: 'change', id: a.id, patch: { title: '伪造标题' } },
    { action: 'change', id: a.id, patch: { ai: '测'.repeat(65537) } }]) {
    expect(() => parseHistoryEdit(edit)).toThrow('档案')
  }
  await Promise.all([
    db.changeHistory({ action: 'save', record: a }),
    db.changeHistory({ action: 'save', record: b }),
    db.changeHistory({ action: 'change', id: a.id, patch: { favorite: true } }),
    db.changeHistory({ action: 'change', id: a.id, patch: { ai: '回复' } }),
    db.changeHistory({ action: 'remove', id: b.id }),
    db.changeHistory({ action: 'change', id: b.id, patch: { ai: '迟到' } })
  ])
  expect((await storage(file).load()).history).toEqual([{ ...a, favorite: true, ai: '回复' }])
  await db.changeHistory({ action: 'clear' })
  expect(await storage(file).load()).toMatchObject({ history: [], secret, provider })
})
