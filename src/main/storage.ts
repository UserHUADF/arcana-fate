import { readFile, writeFile, rename } from 'node:fs/promises'
import { defaults, type Preferences, type Provider } from '../shared/api'
import type { Reading } from '../renderer/src/engine/record'

interface Data {
  prefs:Preferences
  history:Reading[]
  provider:Provider
  secret?:string
}

export function storage(file:string) {
  let data:Data
  async function load() {
    if(data) return data
    try {
      const parsed = JSON.parse(await readFile(file,'utf8'))
      if(!parsed.prefs || !Array.isArray(parsed.history) || !parsed.provider) throw new Error('文件格式无效')
      data=parsed
    } catch(err) {
      if((err as NodeJS.ErrnoException).code!=='ENOENT') throw new Error('档案读取失败，已停止写入以保护原文件')
      data={prefs:defaults,history:[],provider:{baseURL:'',model:''}}
    }
    return data
  }
  let queue = Promise.resolve()
  function save(patch:Partial<Data>) {
    const pending = queue.then(async()=>{
      const next = {...await load(),...patch}
      await writeFile(file+'.tmp',JSON.stringify(next),{mode:0o600})
      await rename(file+'.tmp',file)
      data = next
    })
    queue = pending.catch(()=>{})
    return pending
  }
  return {load,save}
}
