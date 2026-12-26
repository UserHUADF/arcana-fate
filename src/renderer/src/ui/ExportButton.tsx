import { Download, LoaderCircle } from 'lucide-react'
import { useState } from 'react'
import type { Reading } from '../../../domain/record'
import { message, notify, useApp } from '../state'

export function ExportButton({ record }: { record: Reading }) {
  const [busy, setBusy] = useState(false)
  const theme = useApp(state => state.theme)

  async function exportImage() {
    setBusy(true)
    try {
      const { memento } = await import('../engine/memento')
      if (await memento(record, theme)) notify('PNG 纪念卡已保存')
    } catch (error) {
      notify(message(error))
    } finally {
      setBusy(false)
    }
  }

  return <button className="chip" disabled={busy} onClick={exportImage}>
    {busy ? <LoaderCircle className="animate-spin" /> : <Download />}导出纪念图
  </button>
}
