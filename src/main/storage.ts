import { readFile } from 'node:fs/promises'
import { writeAtomic } from './files'
import { emptyArchive, parseArchive, parseHistoryEdit, UnsupportedSchemaError, type ArchiveData } from './schema'
import { editHistory, type HistoryEdit } from '../domain/history'

type ArchivePatch = Partial<Omit<ArchiveData, 'schemaVersion'>>

async function readArchive(file: string): Promise<ArchiveData> {
  try {
    return parseArchive(JSON.parse(await readFile(file, 'utf8')))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return emptyArchive()
    const reason = error instanceof UnsupportedSchemaError ? error.message : '档案读取失败'
    throw new Error(`${reason}，已停止写入以保护原文件。请检查 ${file} 后重新读取。`)
  }
}

export function storage(file: string) {
  let cache: Promise<ArchiveData> | undefined
  let failedRead = false
  let queue = Promise.resolve()

  // 首次读取只执行一次。读取失败时保留拒绝状态，防止后续操作覆盖异常档案。
  function snapshot() {
    return cache ??= readArchive(file).catch(error => {
      failedRead = true
      throw error
    })
  }

  async function load(retry = false) {
    await queue
    // Only an explicit reload can unlock a failed read. An ordinary save,
    // network request or preference lookup must never silently replace it.
    if (retry && failedRead) {
      failedRead = false
      cache = undefined
    }
    return snapshot()
  }

  function commit(change: (current: ArchiveData) => ArchiveData) {
    const pending = queue.then(async () => {
      const next = change(await snapshot())
      try {
        await writeAtomic(file, JSON.stringify(next))
      } catch {
        throw new Error('本次更改未保存，请检查磁盘空间和档案目录的写入权限后重试。')
      }
      cache = Promise.resolve(next)
    })
    // 失败返回给调用者，下一次写入仍从上一个成功提交的版本开始。
    queue = pending.catch(() => {})
    return pending
  }

  function save(patch: ArchivePatch) {
    return commit(current => parseArchive({ ...current, ...patch }, current.history))
  }

  function changeHistory(edit: HistoryEdit) {
    return commit(current => ({
      ...current, history: editHistory(current.history, parseHistoryEdit(edit))
    }))
  }

  async function flush() {
    let pending: Promise<void>
    do {
      pending = queue
      await pending
    } while (pending !== queue)
  }

  return { load, save, changeHistory, flush }
}
