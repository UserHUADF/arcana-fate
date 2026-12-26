import { useState } from 'react'
import { Download, FolderOpen, Trash2, Upload } from 'lucide-react'
import { newReadings } from '../../../../domain/history'
import type { Reading } from '../../../../domain/record'
import { clearHistory, go, mergeReadings, message, notify, useApp } from '../../state'
import { ConfirmDialog } from '../../ui/ConfirmDialog'
import { resetFilters } from '../archive/selection'

interface Preview { records: Reading[], skipped: number }

export function LocalData() {
  const history = useApp(state => state.history)
  const unavailable = useApp(state => Boolean(state.storageError))
  const pending = useApp(state => state.pendingWrites > 0)
  const [clearing, setClearing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [preview, setPreview] = useState<Preview>()
  const disabled = busy || unavailable || pending

  async function backup(mode: 'export' | 'import') {
    setBusy(true)
    try {
      if (mode === 'export') {
        if (await window.api.exportBackup()) notify('档案备份已保存')
        return
      }
      const selected = await window.api.chooseBackup()
      if (!selected) return
      const records = newReadings(history, selected)
      if (!records.length) {
        notify(selected.length ? '这些记录已在本机，无需重复导入' : '备份中没有档案')
        return
      }
      setPreview({ records, skipped: selected.length - records.length })
    } catch (error) {
      notify(message(error))
    } finally {
      setBusy(false)
    }
  }

  return <div className="panel local-data">
    <div className="settings-heading"><FolderOpen /><h2>本地数据</h2>
      <button className="link" onClick={() => go('占卜档案')}>查看档案</button>
    </div>
    <p className="settings-hint" aria-live="polite">
      {unavailable ? '本地档案暂时不可用。' :
        '本机共有 ' + history.length + ' 份档案。备份含明文记录和解读，不含接口配置与密钥，请妥善保管。'}
    </p>
    <div className="settings-actions">
      <button className="chip" disabled={disabled || !history.length} onClick={() => void backup('export')}>
        <Download />导出备份
      </button>
      <button className="chip" disabled={disabled} onClick={() => void backup('import')}><Upload />导入备份</button>
      <button className="chip danger" disabled={disabled || !history.length} onClick={() => setClearing(true)}>
        <Trash2 />清除档案
      </button>
    </div>
    {clearing && <ConfirmDialog destructive title="清除全部档案？" action="确认清除全部"
      close={() => setClearing(false)} confirm={async () => {
        if (await clearHistory()) {
          resetFilters()
          notify('本地档案已清除')
        }
      }}>
      本机的 {history.length} 份记录、收藏及 AI 解读会被永久删除。已导出的图片、备份和接口配置将保留。
    </ConfirmDialog>}
    {preview && <ConfirmDialog title="合并备份到本机？" action="确认导入"
      close={() => setPreview(undefined)} confirm={async () => {
        if (await mergeReadings(preview.records)) {
          resetFilters()
          notify('已导入 ' + preview.records.length + ' 份档案')
        }
      }}>
      将新增 {preview.records.length} 份档案，跳过 {preview.skipped} 份重复记录。已有记录、偏好及接口配置将保持不变。
    </ConfirmDialog>}
  </div>
}
