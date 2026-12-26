import assert from 'node:assert/strict'
import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { launchDesktop } from './desktop.mjs'

// Captured from the v1.1.0 desktop build using only synthetic smoke-test data.
export async function checkLegacy(executablePath, errors) {
  const directory = await mkdtemp(join(tmpdir(), 'arcana-legacy-'))
  const file = join(directory, 'arcana.json')
  const source = await readFile(new URL('../../tests/fixtures/v1.1-archive.json', import.meta.url), 'utf8')
  const legacy = JSON.parse(source)
  const damaged = JSON.stringify({ ...legacy, history: [{ ...legacy.history[0], cards: [] }] })
  await writeFile(file, damaged)
  const { app, page, navigate, click, rows } = await launchDesktop(directory, executablePath, errors)
  try {
    await page.getByRole('alert').getByText(/保护原文件/).waitFor()
    await click('开始排盘')
    assert.ok(await page.getByRole('button', { name: '保存到档案' }).isDisabled())
    assert.equal(await readFile(file, 'utf8'), damaged)
    await writeFile(file, source)
    await click('重新读取')
    await page.getByRole('alert').waitFor({ state: 'hidden' })
    await navigate('占卜档案')
    await rows(3)
    for (const record of legacy.history) {
      await click(record.title)
      if (record.kind === '八字排盘') {
        await page.getByText('四柱命盘', { exact: true }).waitFor()
        assert.equal(await page.locator('.pillars .pillar-symbol').count(), 8)
      } else if (record.kind === '六爻起卦') {
        await page.getByText('本卦 · ' + record.data.original.name, { exact: true }).waitFor()
      } else {
        await page.getByText(record.summary, { exact: true }).waitFor()
        assert.equal(await page.locator('.result-cards button').count(), record.cards.length)
      }
      await click('返回')
    }
    assert.equal(await readFile(file, 'utf8'), source, '只读回看不能触发原档改写')
    await click('切换主题')
  } finally {
    await app.close()
  }
  const migrated = JSON.parse(await readFile(file, 'utf8'))
  assert.equal(migrated.schemaVersion, 1)
  assert.equal(migrated.prefs.theme, 'paper')
  assert.deepEqual(migrated.history, legacy.history)
  console.log('Damaged archive protected, v1.1.0 restored in place, 3 snapshots unchanged')
}
