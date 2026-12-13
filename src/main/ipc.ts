import { app, dialog, ipcMain, safeStorage, type BrowserWindow } from 'electron'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { storage } from './storage'
import { chat, endpoint, listModels } from './ai'
import type { AIStatus, Preferences, Provider, Theme } from '../shared/api'
import type { Reading } from '../renderer/src/engine/record'

export function register(getWindow:()=>BrowserWindow|null,theme:(theme:Theme)=>void) {
  const db = storage(join(app.getPath('userData'),'arcana.json'))
  let sessionKey = ''
  let active:AbortController|undefined
  function handle<T extends unknown[]>(channel:string,fn:(...args:T)=>unknown) {
    ipcMain.handle(channel,(event,...args:T)=>{
      const win = getWindow()
      if(!win || event.senderFrame!==win.webContents.mainFrame) throw new Error('无效请求来源')
      return fn(...args)
    })
  }
  function secure() {
    return safeStorage.isEncryptionAvailable() &&
      (process.platform!=='linux' || safeStorage.getSelectedStorageBackend()!=='basic_text')
  }
  async function status():Promise<AIStatus> {
    const {provider,secret}=await db.load()
    return {...provider,secure:secure() && !sessionKey,hasKey:!!(secret||sessionKey)}
  }
  handle('load',async()=>{
    const {prefs,history}=await db.load()
    theme(prefs.theme)
    return {prefs,history,ai:await status()}
  })
  handle('prefs',async(prefs:Preferences)=>{
    const {theme:mode,sound,reverse,percent,auto}=prefs
    if(!['night','paper'].includes(mode) || !Number.isInteger(percent) || percent<0 || percent>100 ||
      [sound,reverse,auto].some(v=>typeof v!=='boolean')) throw new Error('无效的偏好设置')
    await db.save({prefs:{theme:mode,sound,reverse,percent,auto}})
    theme(mode)
  })
  handle('history',(history:Reading[])=>{
    if(!Array.isArray(history)) throw new Error('无效的档案')
    return db.save({history})
  })
  handle('png',async(bytes:Uint8Array)=>{
    if(!(bytes instanceof Uint8Array) || Buffer.from(bytes.subarray(0,8)).toString('hex')!=='89504e470d0a1a0a') throw new Error('无效的 PNG')
    const {canceled,filePath} = await dialog.showSaveDialog(getWindow()!,{
      title:'导出纪念卡',defaultPath:join(app.getPath('pictures'),'星宿秘境-'+Date.now()+'.png'),
      filters:[{name:'PNG 图片',extensions:['png']}]
    })
    if(canceled || !filePath) return false
    await writeFile(filePath,bytes)
    return true
  })
  async function keyFor(baseURL:string,entered:string) {
    const url=endpoint(baseURL)
    if(entered) return entered
    const {provider:old,secret}=await db.load()
    if(!secret && !sessionKey) return ''
    if(url!==endpoint(old.baseURL)) throw new Error('更换服务地址时请重新输入密钥，或先清除原配置')
    if(sessionKey) return sessionKey
    try {
      return safeStorage.decryptString(Buffer.from(secret!,'base64'))
    } catch {
      throw new Error('系统无法解密原密钥，请重新输入')
    }
  }
  handle('list-models',async(baseURL:string,entered:string)=>listModels(baseURL,await keyFor(baseURL,entered)))
  handle('config',async({baseURL,model}:Provider,entered:string)=>{
    if(!model.trim()) throw new Error('请填写模型名称')
    const provider = {baseURL,model}
    const key = await keyFor(baseURL,entered)
    let secret:string|undefined
    if(key && secure()) {
      try { secret = safeStorage.encryptString(key).toString('base64') }
      catch { /* 本次会话继续使用，明文永不落盘。 */ }
    }
    await db.save({provider,secret})
    sessionKey = secret ? '' : key
    return status()
  })
  handle('clear-ai',async()=>{
    await db.save({provider:{baseURL:'',model:''},secret:undefined})
    sessionKey=''
    return status()
  })
  async function request(provider:Provider,entered:string,prompt:string,test=false) {
    if(active) throw new Error('已有请求在进行')
    const key = await keyFor(provider.baseURL,entered)
    const controller = new AbortController()
    active = controller
    const signal = AbortSignal.any([controller.signal,AbortSignal.timeout(test?20000:120000)])
    const win = getWindow()!
    const stop = ()=>controller.abort()
    win.once('closed',stop)
    try {
      await chat(provider,key,prompt,s=>{
        if(!test && !win.isDestroyed()) win.webContents.send('token',s)
      },signal)
    } catch(err) {
      if(signal.aborted) throw new Error(controller.signal.aborted ? '已停止解读' : '请求超时')
      if(err instanceof SyntaxError) throw new Error('返回的数据不是有效的流式解读')
      throw err
    } finally {
      active=undefined
      win.off('closed',stop)
    }
  }
  handle('test',(provider:Provider,key:string)=>request(provider,key,'连通测试。仅回复“好”。',true))
  handle('interpret',async(prompt:string)=>request((await db.load()).provider,'',prompt))
  handle('cancel',()=>active?.abort())
}
