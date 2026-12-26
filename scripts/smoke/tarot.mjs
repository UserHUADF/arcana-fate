import assert from 'node:assert/strict'
import { question } from './provider.mjs'

export const spreads = new Map([['每日指引', 1], ['圣三角牌阵', 3], ['二选一决策', 5], ['维纳斯之爱', 5]])

export async function checkGuide(page, name) {
  const guide = page.locator('.spread-guide[data-spread="' + name + '"]')
  await guide.waitFor()
  assert.ok((await guide.locator('p').innerText()).length > 12)
  assert.equal(await guide.locator('li').count(), spreads.get(name))
  const bounds = await guide.locator('.spread-description').evaluate(element => {
    const box = element.getBoundingClientRect()
    const workspace = element.closest('.workspace').getBoundingClientRect()
    return box.left >= workspace.left - 1 && box.right <= workspace.right + 1
  })
  assert.ok(bounds, name + ' 说明被裁切')
}

export async function checkFan(page) {
  // Verify the hit targets, not just the decorative backs overlapping them.
  const fan = page.locator('.fan')
  await fan.scrollIntoViewIfNeeded()
  const buttons = fan.locator('button')
  assert.equal(await buttons.count(), 30)
  const missed = await buttons.evaluateAll(elements => elements.flatMap(button => {
    const { left, top, width, height } = button.getBoundingClientRect()
    const hit = document.elementFromPoint(left + width / 2, top + height / 2)
    return hit?.closest('button') === button ? [] : [button.ariaLabel]
  }))
  assert.deepEqual(missed, [], '扇面牌的中央点击区必须可用')
}

export async function tarot({ page, navigate, click, button, capture }) {
  await navigate('仪式占卜')
  await capture('tarot')
  for (const name of spreads.keys()) {
    await button(name).hover()
    await checkGuide(page, name)
  }
  await page.getByLabel('塔罗问题').click()
  for (const name of spreads.keys()) {
    await page.keyboard.press('Tab')
    await checkGuide(page, name)
    assert.ok(await button(name).evaluate(element => element === document.activeElement))
  }
  await page.getByLabel('塔罗问题').fill(question)
  await click('二选一决策')
  await checkGuide(page, '二选一决策')
  await capture('spread-tip')
  await click('开始洗牌')
  await click('再次洗牌')
  await click('切牌')
  await click('开始抽牌')
  await checkFan(page)
  await capture('fan')
  const focusedCard = () => page.evaluate(() => document.activeElement.getAttribute('aria-label'))
  await button('抽取第16张').focus()
  await page.keyboard.press('ArrowRight')
  assert.equal(await focusedCard(), '抽取第17张')
  await page.keyboard.press('Home')
  assert.equal(await focusedCard(), '抽取第1张')
  await page.keyboard.press('End')
  assert.equal(await focusedCard(), '抽取第30张')
  for (const [index, card] of [2, 8, 14, 20, 26].entries()) {
    await click('抽取第' + card + '张')
    await page.locator('.tarot-slots .tarot-flip').nth(index).waitFor()
    if (index === 0) {
      await navigate('今日黄历')
      await navigate('仪式占卜')
      assert.equal(await page.locator('.tarot-slots .tarot-flip').count(), 1)
      assert.equal(await page.locator('.tarot-intention').innerText(), question)
    }
  }
  await click('翻开现状')
  await page.locator('.tarot-flip[data-visible=true]').waitFor()
  await capture('flip')
  await click('一键翻牌')
  await page.getByText(/牌阵综述/).waitFor()
  const revealed = page.locator('.result-cards button')
  assert.equal(await revealed.count(), 5)
  await revealed.last().click()
  assert.equal(await revealed.last().getAttribute('aria-pressed'), 'true')
  await capture('summary')
}

export async function library({ page, click, navigate, button, capture }) {
  await navigate('78张牌典')
  await capture('library')
  const cards = page.locator('.library .grid button')
  assert.equal(await cards.count(), 78)
  await click('水')
  await page.getByLabel('搜索牌典').fill('圣杯')
  assert.equal(await cards.count(), 14)
  await click('圣杯二')
  const modal = page.getByRole('dialog')
  await modal.waitFor()
  await click('翻转卡牌')
  await button('查看正位释义').waitFor()
  await capture('card')
  await page.keyboard.press('ArrowRight')
  await page.getByRole('dialog', { name: '圣杯三牌义' }).waitFor()
  await page.keyboard.press('Escape')
  await modal.waitFor({ state: 'hidden' })
  assert.ok(await button('圣杯二').evaluate(element => element === document.activeElement), '关闭牌义后应恢复键盘焦点')
  await click('圣杯二')
  await click('关闭牌义')
  await modal.waitFor({ state: 'hidden' })
}
