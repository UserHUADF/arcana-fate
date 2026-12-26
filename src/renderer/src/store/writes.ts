import type { Reading } from '../../../domain/record'
import { editHistory, type HistoryEdit } from '../../../domain/history'
import type { Preferences } from '../../../shared/api'

interface Snapshot {
  prefs: Preferences
  history: Reading[]
}

export type Change =
  | { kind: 'prefs', patch: Partial<Preferences> }
  | { kind: 'history', edit: HistoryEdit }

interface Job {
  change: Change
  started: boolean
  result: Promise<boolean>
}

function isSliderChange(change: Change) {
  return change.kind === 'prefs' && change.patch.percent !== undefined &&
    Object.keys(change.patch).length === 1
}

function apply(snapshot: Snapshot, change: Change): Snapshot {
  return change.kind === 'prefs'
    ? { ...snapshot, prefs: { ...snapshot.prefs, ...change.patch } }
    : { ...snapshot, history: editHistory(snapshot.history, change.edit) }
}

// 只将已提交的数据作为下一次写入的基础。界面可以提前显示尚未提交的操作。
export function createWrites(
  initial: Snapshot,
  publish: (snapshot: Snapshot, pending: number) => void,
  report: (error: unknown) => void
) {
  let confirmed = initial
  let visible = initial
  const pending: Job[] = []
  let queue = Promise.resolve()

  async function commit(job: Job) {
    job.started = true
    const { change } = job
    const next = apply(confirmed, change)
    try {
      if (change.kind === 'prefs') await window.api.preferences(next.prefs)
      else await window.api.changeHistory(change.edit)
      confirmed = next
      return true
    } catch (error) {
      // 移除失败操作造成的影响，保留排在它后面的用户操作。
      visible = pending.slice(1).reduce((state, item) => apply(state, item.change), confirmed)
      report(error)
      return false
    } finally {
      pending.shift()
      publish(visible, pending.length)
    }
  }

  function enqueue(change: Change) {
    let job = pending.at(-1)
    // 滑块拖动产生大量连续输入，尚未开始写盘的相邻值只提交最后一个。
    if (job && !job.started && isSliderChange(job.change) && isSliderChange(change)) {
      job.change = change
    } else {
      const next: Job = { change, started: false, result: queue.then(() => commit(next)) }
      pending.push(next)
      queue = next.result.then(() => {})
      job = next
    }
    visible = apply(visible, change)
    publish(visible, pending.length)
    return job.result
  }

  async function flush() {
    let current: Promise<void>
    do {
      current = queue
      await current
    } while (current !== queue)
  }

  return { enqueue, flush }
}
