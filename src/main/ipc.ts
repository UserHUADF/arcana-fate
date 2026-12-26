import { app, dialog, ipcMain, safeStorage, type BrowserWindow } from 'electron'
import { join } from 'node:path'
import type { CloseStage, DesktopCommands, Theme } from '../shared/api'
import { createCredentials } from './credentials'
import { savePNG } from './export'
import { readBackup, writeBackup } from './backup'
import { createRequests, type RequestTarget } from './requests'
import { parsePreferences } from './schema'
import { storage } from './storage'

function requestTarget(win: BrowserWindow): RequestTarget {
  const web = win.webContents
  return {
    onClose(abort) {
      win.once('closed', abort)
      web.once('did-start-navigation', abort)
      web.once('render-process-gone', abort)
      return () => {
        win.off('closed', abort)
        web.off('did-start-navigation', abort)
        web.off('render-process-gone', abort)
      }
    },
    send(token, id) {
      if (!web.isDestroyed()) web.send('token', token, id)
    }
  }
}

export function register(
  getWindow: () => BrowserWindow | null,
  setTheme: (theme: Theme) => void,
  onCloseProgress: (stage: CloseStage) => void
) {
  const db = storage(join(app.getPath('userData'), 'arcana.json'))
  const credentials = createCredentials(db, safeStorage)
  const requests = createRequests(credentials)

  function handle<K extends keyof DesktopCommands>(
    name: K,
    action: (win: BrowserWindow, ...args: Parameters<DesktopCommands[K]>) => ReturnType<DesktopCommands[K]>
  ) {
    ipcMain.handle(name, (event, ...args: Parameters<DesktopCommands[K]>) => {
      const win = getWindow()
      if (!win || win.isDestroyed() || event.sender !== win.webContents ||
          event.senderFrame !== win.webContents.mainFrame) {
        throw new Error('无效请求来源')
      }
      return action(win, ...args)
    })
  }

  handle('load', async () => {
    const { prefs, history } = await db.load(true)
    setTheme(prefs.theme)
    return { prefs, history, ai: await credentials.status() }
  })
  handle('preferences', async (_, input) => {
    const prefs = parsePreferences(input)
    await db.save({ prefs })
    setTheme(prefs.theme)
  })
  handle('changeHistory', (_, edit) => db.changeHistory(edit))
  const backupFilter = [{ name: '星宿秘境档案', extensions: ['json'] }]
  handle('exportBackup', async win => {
    const { history } = await db.load()
    const { canceled, filePath } = await dialog.showSaveDialog(win, {
      title: '导出备份 · 仅包含档案与解读',
      defaultPath: join(app.getPath('documents'), '星宿秘境-档案备份-' + Date.now() + '.json'),
      filters: backupFilter
    })
    if (canceled || !filePath) return false
    await writeBackup(filePath, history)
    return true
  })
  handle('chooseBackup', async win => {
    const { canceled, filePaths } = await dialog.showOpenDialog(win, {
      title: '选择星宿秘境备份或旧版档案', properties: ['openFile'], filters: backupFilter
    })
    return canceled || !filePaths[0] ? null : readBackup(filePaths[0])
  })
  handle('savePNG', (win, bytes) => savePNG(bytes, async () => {
    const { canceled, filePath } = await dialog.showSaveDialog(win, {
      title: '导出纪念卡',
      defaultPath: join(app.getPath('pictures'), '星宿秘境-' + Date.now() + '.png'),
      filters: [{ name: 'PNG 图片', extensions: ['png'] }]
    })
    return canceled ? undefined : filePath
  }))
  handle('saveAI', (_, provider, key) => credentials.save(provider, key))
  handle('clearAI', () => credentials.clear())
  handle('listModels', (win, baseURL, key, id) => requests.models(requestTarget(win), baseURL, key, id))
  handle('testAI', (win, provider, key, id) => requests.test(requestTarget(win), provider, key, id))
  handle('interpret', (win, prompt, id) => requests.interpret(requestTarget(win), prompt, id))
  handle('cancel', async (_, id) => requests.cancel(id))
  handle('closeProgress', async (_, stage) => {
    if (stage !== 'draining' && stage !== 'failed' && stage !== 'ready') throw new Error('无效的关闭状态')
    onCloseProgress(stage)
  })

  return {
    async flush() {
      requests.abort()
      await credentials.flush()
      await db.flush()
    }
  }
}
