import type { Reading } from './record'

/** Both processes replay the same commands. Ordinary edits send only the changed fields. */
export type HistoryEdit =
  | { action: 'save', record: Reading }
  | { action: 'merge', records: Reading[] }
  | { action: 'change', id: string, patch: Partial<Pick<Reading, 'ai' | 'favorite'>> }
  | { action: 'remove', id: string }
  | { action: 'clear' }

export function newReadings(history: Reading[], incoming: Reading[]) {
  const known = new Set(history.map(item => item.id))
  return incoming.filter(item => !known.has(item.id))
}

export function editHistory(history: Reading[], edit: HistoryEdit): Reading[] {
  switch (edit.action) {
    case 'save':
      return history.some(item => item.id === edit.record.id)
        ? history.map(item => item.id === edit.record.id ? edit.record : item)
        : [edit.record, ...history]
    case 'change':
      return history.map(item => item.id === edit.id ? { ...item, ...edit.patch } : item)
    case 'merge': {
      const added = newReadings(history, edit.records)
      return added.length ? [...history, ...added].sort((a, b) => b.time - a.time) : history
    }
    case 'remove':
      return history.filter(item => item.id !== edit.id)
    case 'clear':
      return []
  }
}
