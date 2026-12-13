import { contextBridge, ipcRenderer } from 'electron'
import type { DesktopAPI } from '../shared/api'

const api:DesktopAPI = {
  platform:process.platform,
  load:()=>ipcRenderer.invoke('load'),
  preferences:prefs=>ipcRenderer.invoke('prefs',prefs),
  saveHistory:history=>ipcRenderer.invoke('history',history),
  savePNG:png=>ipcRenderer.invoke('png',png),
  saveAI:(provider,key)=>ipcRenderer.invoke('config',provider,key),
  clearAI:()=>ipcRenderer.invoke('clear-ai'),
  listModels:(baseURL,key)=>ipcRenderer.invoke('list-models',baseURL,key),
  testAI:(provider,key)=>ipcRenderer.invoke('test',provider,key),
  interpret:prompt=>ipcRenderer.invoke('interpret',prompt),
  onToken(listener) {
    const handle = (_e:Electron.IpcRendererEvent, token:string)=>listener(token)
    ipcRenderer.on('token',handle)
    return ()=>ipcRenderer.removeListener('token',handle)
  },
  cancel:()=>ipcRenderer.invoke('cancel')
}
contextBridge.exposeInMainWorld('api',api)
