import { _electron } from 'playwright-core'
import assert from 'node:assert/strict'
import { realpath } from 'node:fs/promises'
import { join, relative } from 'node:path'

export async function launchDesktop(directory, executablePath, errors) {
  const app = await _electron.launch({
    executablePath,
    args: [...(executablePath ? [] : ['.']), '--user-data-dir=' + directory],
    timeout: 30_000
  })
  try {
    // Never allow the destructive archive checks to run against a regular profile.
    const userData = await app.evaluate(({ app }) => app.getPath('userData'))
    assert.equal(relative(await realpath(directory), await realpath(userData)), '', '测试需要隔离的用户目录')
    const page = await app.firstWindow()
    page.setDefaultTimeout(10_000)
    page.on('pageerror', error => {
      errors.push(error.message)
      console.error(error.message)
    })
    page.on('console', message => {
      if (message.type() === 'error') console.error(message.text())
    })
    const button = name => page.getByRole('button', { name, exact: true })
    const click = name => button(name).first().click()
    const navigate = async name => {
      await page.getByRole('navigation').getByRole('button', { name, exact: true }).click()
      await page.locator('.workspace[aria-label="' + name + '"]').waitFor()
    }
    await button('开始排盘').waitFor({ timeout: 25_000 })
    const options = await app.evaluate(({ BrowserWindow }) => {
      const win = BrowserWindow.getAllWindows()[0]
      const prefs = win.webContents.getLastWebPreferences()
      return {
        resizable: win.isResizable(), maximizable: win.isMaximizable(),
        contextIsolation: prefs.contextIsolation, sandbox: prefs.sandbox, nodeIntegration: prefs.nodeIntegration
      }
    })
    assert.deepEqual(options, {
      resizable: true, maximizable: true, contextIsolation: true, sandbox: true, nodeIntegration: false
    })
    return {
      app, page, button, click, navigate,
      capture: name => checkLayout(page, name, directory),
      resize: (width, height) => resize(app, page, width, height),
      rows: count => page.waitForFunction(expected =>
        document.querySelectorAll('.archive-row').length === expected, count)
    }
  } catch (error) {
    await app.close()
    throw error
  }
}

async function resize(app, page, width, height) {
  const size = await app.evaluate(({ BrowserWindow }, [width, height]) => {
    const win = BrowserWindow.getAllWindows()[0]
    if (win.isMaximized()) win.unmaximize()
    win.setContentSize(width, height)
    return win.getContentSize()
  }, [width, height])
  // The native window manager may cap the dimensions or round fractional DPI.
  // Chromium can report new window dimensions a frame before it recomputes
  // viewport units, media queries and the titlebar overlay.
  await page.waitForFunction(([w, h]) =>
    Math.abs(innerWidth - w) <= 2 && Math.abs(innerHeight - h) <= 2 &&
    Math.abs(document.getElementById('root').clientHeight - innerHeight) <= 2, size)
  const measured = await page.evaluate(() => [innerWidth, innerHeight])
  console.log('Requested', width, height, 'measured', ...measured)
  return measured
}

async function checkLayout(page, name, directory) {
  await page.locator('.workspace > *').first().waitFor()
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  const layout = await page.evaluate(() => {
    const rect = selector => {
      const element = document.querySelector(selector)
      const { left, top, right, bottom } = element.getBoundingClientRect()
      return {
        left, top, right, bottom,
        overflowX: element.scrollWidth - element.clientWidth,
        overflowY: element.scrollHeight - element.clientHeight
      }
    }
    const titleArea = navigator.windowControlsOverlay?.getTitlebarAreaRect()
    return {
      width: innerWidth, height: innerHeight, platform: window.api.platform,
      root: rect('#root'), app: rect('.app'), header: rect('.title-bar'), tools: rect('.bar-tools'),
      sidebar: rect('.sidebar'), main: rect('main'), content: rect('.workspace'), footer: rect('footer'),
      footerText: document.querySelector('footer').innerText,
      titleAreaRight: titleArea?.width ? titleArea.right : null
    }
  })
  const { width, height, sidebar, header, tools, main, content, footer } = layout
  const tolerance = 2
  const check = (ok, reason) => assert.ok(ok, name + ' ' + reason + ' ' + JSON.stringify(layout))
  for (const key of ['root', 'app', 'header', 'sidebar', 'main', 'content', 'footer']) {
    const box = layout[key]
    check(box.left >= -tolerance && box.right <= width + tolerance, key + ' 超出窗口宽度')
    check(box.top >= -tolerance && box.bottom <= height + tolerance, key + ' 超出窗口高度')
    check(box.overflowX <= tolerance, key + ' 横向溢出')
    // Only the workspace and navigation may scroll vertically on small displays.
    if (key !== 'content' && key !== 'sidebar') check(box.overflowY <= tolerance, key + ' 纵向溢出')
  }
  check(Math.abs(sidebar.right - main.left) <= tolerance && Math.abs(width - main.right) <= tolerance,
    '内容区域没有贴合导航和窗口')
  check(header.bottom <= main.top + tolerance && content.top >= main.top - tolerance, '标题栏覆盖内容')
  check(footer.top >= content.bottom - tolerance && Math.abs(footer.bottom - height) <= tolerance, '页脚位置不正确')
  check(Math.abs(content.bottom - footer.top) <= tolerance, '内容区与页脚之间出现空隙')
  check(tools.top >= header.top - tolerance && tools.bottom <= header.bottom + tolerance, '标题栏控件越界')
  if (layout.platform === 'win32') {
    const limit = layout.titleAreaRight ?? width - 138
    check(tools.right <= limit + tolerance, '音效和主题按钮与 Windows 窗口按钮重叠')
  }
  assert.match(layout.footerText, /仅供参考/)
  await page.screenshot({ path: join(directory, name + '.png'), scale: 'css', animations: 'disabled' })
  console.log(name, width + '×' + height, 'workspace scroll', content.overflowY)
}
