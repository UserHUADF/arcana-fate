import { app, BrowserWindow, Menu, screen } from 'electron'
import { join } from 'node:path'
import { register } from './ipc'
import { createCloseGuard } from './windowClose'
import { fitWindow, minimumSize, titleBarHeight } from '../shared/layout'
import type { Theme } from '../shared/api'

const windows = process.platform === 'win32'
const developmentURL = !app.isPackaged && process.env.ELECTRON_RENDERER_URL
let main: BrowserWindow | null = null
let services: ReturnType<typeof register>
let quitting = false
let closeGuard: ReturnType<typeof createCloseGuard> | undefined

function overlay(theme: Theme) {
  return {
    color: theme === 'paper' ? '#f8f6ef' : '#101923',
    symbolColor: theme === 'paper' ? '#332c25' : '#e7e6df',
    height: titleBarHeight
  }
}

function focusMain() {
  if (!main || main.isDestroyed()) return
  if (main.isMinimized()) main.restore()
  main.show()
  main.focus()
}

function createWindow() {
  const workArea = screen.getPrimaryDisplay().workAreaSize
  const win = new BrowserWindow({
    ...fitWindow(workArea), ...minimumSize(workArea),
    title: '星宿秘境 · Arcana & Fate',
    show: false, backgroundColor: '#101923',
    ...(windows
      ? { titleBarStyle: 'hidden', titleBarOverlay: overlay('night') } as const
      : { titleBarStyle: 'hiddenInset', trafficLightPosition: { x: 15, y: 15 } } as const),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true, sandbox: true, nodeIntegration: false
    }
  })
  main = win
  const content = win.webContents
  content.setWindowOpenHandler(() => ({ action: 'deny' }))
  content.on('will-navigate', event => event.preventDefault())
  content.session.setPermissionRequestHandler((_web, _permission, callback) => callback(false))
  content.session.setPermissionCheckHandler(() => false)

  let closing = false
  let flushed = false
  const guard = createCloseGuard({
    request: () => content.send('before-close'),
    resume() {
      closing = false
      quitting = false
      focusMain()
    },
    async finish() {
      await services.flush()
      flushed = true
      if (!win.isDestroyed()) win.close()
      if (quitting && process.platform === 'darwin') app.quit()
    }
  })
  closeGuard = guard
  content.on('render-process-gone', () => guard.acknowledge('ready'))
  win.on('close', event => {
    if (flushed) return
    event.preventDefault()
    if (closing) return
    closing = true
    guard.start(content.isDestroyed() || content.isCrashed())
  })
  win.once('closed', () => {
    guard.dispose()
    closeGuard = undefined
    main = null
  })
  win.once('ready-to-show', () => { if (!closing) win.show() })
  if (developmentURL) void win.loadURL(developmentURL)
  else void win.loadFile(join(__dirname, '../renderer/index.html'))
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', focusMain)
  app.on('before-quit', () => { quitting = true })
  app.whenReady().then(() => {
    if (process.platform !== 'darwin') Menu.setApplicationMenu(null)
    services = register(() => main, theme => {
      if (windows) main?.setTitleBarOverlay(overlay(theme))
    }, stage => closeGuard?.acknowledge(stage))
    createWindow()
    app.on('activate', () => { if (main) focusMain(); else createWindow() })
  })
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
}
