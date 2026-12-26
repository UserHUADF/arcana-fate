import { memo, useMemo, useState } from 'react'
import { Archive, Coins, Layers3, Orbit, Search, SearchX, Sparkles, Star, Trash2 } from 'lucide-react'
import type { Reading } from '../../../../domain/record'
import { go, patchReading, removeReading, update, useApp } from '../../state'
import { PageTitle } from '../../ui/Controls'
import { ExportButton } from '../../ui/ExportButton'
import { ConfirmDialog } from '../../ui/ConfirmDialog'
import { archiveKinds, filterArchive, preview, timestamp } from './filters'
import { resetFilters, useFilters } from './selection'
import './archive.css'

const symbols = { 八字排盘: Orbit, 六爻起卦: Coins, 塔罗占卜: Layers3 }

const ArchiveRow = memo(function ArchiveRow({ record, onDelete }: {
  record: Reading
  onDelete(record: Reading): void
}) {
  const Symbol = symbols[record.kind]
  const summary = preview(record)
  return <li className="archive-row">
    <div className="archive-symbol" data-kind={record.kind}><Symbol aria-hidden /></div>
    <div className="archive-body">
      <small>
        <span>{record.kind}</span>
        <time dateTime={new Date(record.time).toISOString()}>{timestamp(record)}</time>
        {record.ai && <span className="archive-ai"><Sparkles aria-hidden />AI 解读</span>}
      </small>
      <h3>
        <button title={record.title} onClick={() => update({ result: record })}>{record.title}</button>
      </h3>
      <p title={summary}>{summary}</p>
    </div>
    <div className="archive-actions">
      <button className="icon" aria-label={record.favorite ? '取消收藏' : '收藏'}
        title={record.favorite ? '取消收藏' : '收藏'} aria-pressed={record.favorite}
        onClick={() => void patchReading(record.id, { favorite: !record.favorite })}>
        <Star fill={record.favorite ? 'currentColor' : 'none'} />
      </button>
      <ExportButton record={record} />
      <button className="icon" aria-label="删除档案" title="删除档案" onClick={() => onDelete(record)}>
        <Trash2 />
      </button>
    </div>
  </li>
})

function EmptyArchive({ hasRecords }: { hasRecords: boolean }) {
  const unavailable = useApp(state => Boolean(state.storageError))
  if (unavailable) return <div className="archive-empty">
    <Archive /><h2>本地档案暂时无法读取</h2><p>原文件已保留。请按上方提示检查后重新读取。</p>
  </div>
  return <div className="archive-empty">
    {hasRecords ? <SearchX /> : <Archive />}
    <h2>{hasRecords ? '没有匹配的档案' : '尚未留下占卜记录'}</h2>
    <p>{hasRecords ? '试试其他关键词，或清空筛选查看全部档案。' : '排盘、起卦或抽牌后，保存的解读会出现在这里。'}</p>
    {hasRecords
      ? <button className="secondary" onClick={resetFilters}>查看全部档案</button>
      : <button className="secondary" onClick={() => go('八字排盘')}>去排盘</button>}
  </div>
}

export default function ArchivePage() {
  const history = useApp(state => state.history)
  const filters = useFilters()
  const [removing, setRemoving] = useState<Reading | null>(null)
  const filtered = filters.kind !== '全部' || filters.favorite || filters.query.length > 0
  const records = useMemo(() => filterArchive(history, filters), [history, filters])

  return <div className="page archive-page">
    <PageTitle title="占卜档案" english="Archive">
      <label className="search">
        <Search aria-hidden />
        <input type="search" aria-label="搜索档案" placeholder="搜索称呼、问题、牌名或卦名"
          autoComplete="off" spellCheck={false} value={filters.query}
          onChange={event => useFilters.setState({ query: event.target.value })} />
      </label>
    </PageTitle>
    <div className="archive-toolbar">
      <div role="group" aria-label="档案类型" className="archive-types">
        {archiveKinds.map(kind => <button key={kind} aria-label={kind === '全部' ? '全部类型' : kind + '档案'}
          aria-pressed={filters.kind === kind} onClick={() => useFilters.setState({ kind })}>{kind}</button>)}
      </div>
      <button className="chip" aria-pressed={filters.favorite}
        onClick={() => useFilters.setState({ favorite: !filters.favorite })}>
        <Star fill={filters.favorite ? 'currentColor' : 'none'} />只看收藏
      </button>
      {filtered && <button className="link" onClick={resetFilters}>清空筛选</button>}
      <small role="status">{filtered ? '匹配 ' + records.length + ' / ' + history.length + ' 份' : '共 ' + history.length + ' 份档案'}</small>
    </div>
    {records.length ? <ul className="archive-list">
      {records.map(record => <ArchiveRow key={record.id} record={record} onDelete={setRemoving} />)}
    </ul> : <EmptyArchive hasRecords={!!history.length} />}
    {removing && <ConfirmDialog destructive title="删除这份档案？" action="确认删除" close={() => setRemoving(null)}
      confirm={async () => {
        const removed = await removeReading(removing.id)
        if (removed && !useApp.getState().history.length) resetFilters()
      }}>
      「{removing.title}」及其中的解读将从本机移除，删除后无法恢复。
    </ConfirmDialog>}
  </div>
}
