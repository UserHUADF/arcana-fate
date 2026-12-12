import { app, BrowserWindow, screen, Menu } from 'electron'
import { join } from 'node:path'
import { register } from './ipc'
import { fitWindow } from '../shared/layout'
import type { Theme } from '../shared/api'

const win32 = process.platform === 'win32'
const devURL = !app.isPackaged && process.env.ELECTRON_RENDERER_URL
let main: BrowserWindow | null = null
const overlay = (theme: Theme) => ({
  color: theme === 'paper' ? '#F5EFE2' : '#0B0E17',
  symbolColor: theme === 'paper' ? '#2B231B' : '#F3D9A4',
  height: Math.round(36 * (main?.getContentSize()[1] ?? 660) / 660)
})
function createWindow() {
  const size = fitWindow(screen.getPrimaryDisplay().workAreaSize)
  main = new BrowserWindow({
    ...size, show: false, title: '星宿秘境 · Arcana & Fate', backgroundColor: '#0B0E17',
    resizable: false, maximizable: false, fullscreenable: false,
    ...(win32 ? { titleBarStyle: 'hidden', titleBarOverlay: { ...overlay('night'), height: Math.round(36 * size.height / 660) } } as const :
      { titleBarStyle: 'hiddenInset', trafficLightPosition: { x: 14, y: 12 } } as const),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true, sandbox: true, nodeIntegration: false
    }
  })
  main.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  main.webContents.on('will-navigate', event => event.preventDefault())
  main.webContents.session.setPermissionRequestHandler((_web, _permission, callback) => callback(false))
  main.once('ready-to-show', () => main?.show())
  main.on('closed', () => { main = null })
  if (devURL) void main.loadURL(devURL)
  else void main.loadFile(join(__dirname, '../renderer/index.html'))
}

app.whenReady().then(() => {
  if (process.platform !== 'darwin') Menu.setApplicationMenu(null)
  register(() => main, theme => {
    if (win32) main?.setTitleBarOverlay(overlay(theme))
  })
  createWindow()
  app.on('activate', () => { if (!main) createWindow() })
})
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
