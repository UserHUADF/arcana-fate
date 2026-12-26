import assert from 'node:assert/strict'
import { mkdtemp, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { launchDesktop } from './smoke/desktop.mjs'
import { checkFan, spreads } from './smoke/tarot.mjs'

const directory = await mkdtemp(join(tmpdir(), 'arcana-layout-'))
const executable = process.argv[2] && resolve(process.argv[2])
const errors = []
console.log(directory)
const { app, page, click, button, resize, capture, rows } = await launchDesktop(directory, executable, errors)
const modifier = process.platform === 'darwin' ? 'Meta' : 'Control'
const shortcut = key => page.keyboard.press(modifier + '+' + key)
const pages = ['八字排盘', '六爻起卦', '今日黄历', '仪式占卜', '78张牌典', '占卜档案', '设置']
const route = name => page.locator('.workspace[aria-label="' + name + '"]')
const active = locator => locator.evaluate(input => input === document.activeElement)

async function navigate(index) {
  await shortcut(index)
  await route(pages[index - 1]).waitFor()
  assert.equal(await page.locator('nav [aria-current]').getAttribute('aria-label'), pages[index - 1])
}

async function layoutMatrix() {
  for (const theme of ['night', 'paper']) {
    if (theme === 'paper') await click('切换主题')
    await page.locator('.app[data-theme=' + theme + ']').waitFor()
    for (const [width, height] of [[760, 520], [1000, 600], [1920, 1080]]) {
      await resize(width, height)
      for (let index = 1; index <= pages.length; index++) {
        await navigate(index)
        await capture([theme, width, index].join('-'))
        // Intentional text ellipsis is permitted, clipped controls are not.
        const cropped = await page.locator('button, .workspace input, .workspace select').evaluateAll(items =>
          items.filter(item => item.clientWidth && item.scrollWidth - item.clientWidth > 3 &&
            getComputedStyle(item).textOverflow !== 'ellipsis' && !item.closest('.fan,.tarot-slots'))
            .map(item => [item.ariaLabel || item.innerText, item.scrollWidth - item.clientWidth]))
        assert.deepEqual(cropped, [], theme + ' ' + width + ' ' + pages[index - 1] + ' 控件被裁切')
      }
    }
  }
}

async function keyboard() {
  await navigate(1)
  const name = page.getByPlaceholder('请输入称呼')
  await name.fill('输入中')
  await name.dispatchEvent('keydown', {
    key: '4', isComposing: true, ctrlKey: modifier === 'Control', metaKey: modifier === 'Meta'
  })
  assert.ok(await route('八字排盘').isVisible(), '输入法选词时不切换页面')
  await click('重置')
  assert.equal(await name.inputValue(), '')
  await navigate(5)
  await shortcut('f')
  assert.ok(await active(page.getByLabel('搜索牌典')))
  await click('圣杯二')
  await page.getByRole('dialog').waitFor()
  await shortcut(7)
  await shortcut('f')
  assert.ok(await page.getByRole('dialog').isVisible(), '快捷键不能关闭牌义弹窗')
  assert.ok(await route('78张牌典').isVisible())
  await page.keyboard.press('Escape')
  await navigate(7)
  await page.getByRole('switch', { name: '自动存入档案' }).click()
  await navigate(1)
  await click('开始排盘')
  await button('保存到档案').waitFor()
  await shortcut('s')
  await button('已存入档案').waitFor()
  await shortcut('s')
  await navigate(7)
  await page.keyboard.press('Alt+ArrowLeft')
  await page.getByText('四柱命盘', { exact: true }).waitFor()
  await page.keyboard.press('Alt+ArrowLeft')
  await route('八字排盘').waitFor()
  await navigate(6)
  await rows(1)
  await shortcut('f')
  assert.ok(await active(page.getByLabel('搜索档案')))
  console.log('Navigation, IME, modal, search, save and return shortcuts OK')
}

async function allSpreads() {
  await navigate(4)
  for (const [name, count] of spreads) {
    await page.getByLabel('塔罗问题').fill(name)
    await click(name)
    await click('开始洗牌')
    await click('开始抽牌')
    await checkFan(page)
    for (let i = 0; i < count; i++) await click('抽取第' + (i % 2 ? 1 : 30) + '张')
    await click(count === 1 ? '翻开核心启示' : '一键翻牌')
    await page.getByText(name + ' · 牌阵综述', { exact: true }).waitFor()
    assert.equal(await page.locator('.result-cards button').count(), count)
    await shortcut('s')
    await button('已存入档案').waitFor()
    await capture('result-' + name)
    await page.keyboard.press('Alt+ArrowLeft')
    await route('仪式占卜').waitFor()
  }
  await navigate(6)
  await rows(5)
  await capture('compact-history')
  const { history } = JSON.parse(await readFile(join(directory, 'arcana.json'), 'utf8'))
  assert.equal(history.length, 5)
  for (const reading of history.filter(record => record.kind === '塔罗占卜')) {
    assert.equal(reading.question, reading.spread)
    assert.equal(new Set(reading.cards.map(pick => pick.card.id)).size, spreads.get(reading.spread))
    await click(reading.title)
    await page.getByText(reading.summary, { exact: true }).waitFor()
    await click('返回')
  }
  console.log('All four spreads, both fan edges and saved snapshots OK')
}

try {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await click('音效')
  await layoutMatrix()
  await resize(760, 520)
  await keyboard()
  await allSpreads()
  assert.deepEqual(errors, [])
} finally {
  await app.close()
}
