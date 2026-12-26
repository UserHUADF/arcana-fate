import { contextBridge, ipcRenderer } from 'electron'
import type { DesktopAPI, DesktopCommands } from '../shared/api'

function invoke<K extends keyof DesktopCommands>(
  name: K,
  ...args: Parameters<DesktopCommands[K]>
): ReturnType<DesktopCommands[K]> {
  return ipcRenderer.invoke(name, ...args) as ReturnType<DesktopCommands[K]>
}

// Only expose the fixed command list and payloads. Never forward the Electron event.
const api: DesktopAPI = {
  platform: process.platform,
  load: () => invoke('load'),
  preferences: prefs => invoke('preferences', prefs),
  changeHistory: edit => invoke('changeHistory', edit),
  exportBackup: () => invoke('exportBackup'),
  chooseBackup: () => invoke('chooseBackup'),
  savePNG: png => invoke('savePNG', png),
  saveAI: (provider, key) => invoke('saveAI', provider, key),
  clearAI: () => invoke('clearAI'),
  listModels: (baseURL, key, id) => invoke('listModels', baseURL, key, id),
  testAI: (provider, key, id) => invoke('testAI', provider, key, id),
  interpret: (prompt, id) => invoke('interpret', prompt, id),
  cancel: id => invoke('cancel', id),
  closeProgress: stage => invoke('closeProgress', stage),
  onToken(listener) {
    const handle = (_event: Electron.IpcRendererEvent, token: string, id: string) => listener(token, id)
    ipcRenderer.on('token', handle)
    return () => { ipcRenderer.removeListener('token', handle) }
  },
  onBeforeClose(listener) {
    const handle = () => listener()
    ipcRenderer.on('before-close', handle)
    return () => { ipcRenderer.removeListener('before-close', handle) }
  }
}
contextBridge.exposeInMainWorld('api', api)
