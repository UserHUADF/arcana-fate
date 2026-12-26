import { Component, Suspense, lazy, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { AlertTriangle, ArrowLeft, RefreshCw } from 'lucide-react'
import { go, init, useApp, type Page } from '../state'
import { Navigation, TitleBar } from './Navigation'
import { useShortcuts } from './shortcuts'
import { BirthForm } from '../features/birth/BirthForm'
import { Ornament } from '../ui/Controls'
import type { Reading } from '../../../domain/record'
import './shell.css'

const routes = {
  '八字排盘': BirthForm,
  '六爻起卦': lazy(() => import('../features/coins/CoinRitual')),
  '今日黄历': lazy(() => import('../features/almanac/Almanac')),
  '仪式占卜': lazy(() => import('../features/tarot/Tarot')),
  '78张牌典': lazy(() => import('../features/tarot/Library')),
  '占卜档案': lazy(() => import('../features/archive/ArchivePage')),
  '设置': lazy(() => import('../features/settings/Settings'))
} satisfies Record<Page, React.ComponentType>

const Result = lazy(() => import('../features/results/Result'))

class PageBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (!this.state.failed) return this.props.children
    return <div className="error-page">
      <AlertTriangle />
      <h2>暂时无法显示此页</h2>
      <p>可以切换到其他页面，或重新打开当前功能。</p>
      <button className="secondary" onClick={() => {
        go(useApp.getState().page)
        this.setState({ failed: false })
      }}><ArrowLeft />重新打开</button>
    </div>
  }
}

const positions: Partial<Record<Page, number>> = {}

function View({ page, record }: { page: Page, record: Reading | null }) {
  const route = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const element = route.current!
    if (!record) element.scrollTop = positions[page] ?? 0
    element.focus({ preventScroll: true })
    return () => {
      if (!record) positions[page] = element.scrollTop
    }
  }, [page, record?.id])
  const Current = routes[page]
  return <section ref={route} tabIndex={-1} className="workspace" aria-label={record?.title ?? page}>
    {record ? <Result record={record} /> : <Current />}
  </section>
}

function StorageWarning() {
  const error = useApp(state => state.storageError)
  const [busy, setBusy] = useState(false)
  if (!error) return null
  async function retry() {
    setBusy(true)
    try { await init() } finally { setBusy(false) }
  }
  return <div className="storage-warning" role="alert">
    <AlertTriangle /><span>{error}</span>
    <button className="link" disabled={busy} onClick={retry}><RefreshCw />重新读取</button>
  </div>
}

export function App() {
  useShortcuts()
  const page = useApp(state => state.page)
  const record = useApp(state => state.result)
  const theme = useApp(state => state.theme)
  const notice = useApp(state => state.notice)
  const location = record?.id ?? page

  return <div className="app" data-theme={theme}>
    <Navigation />
    <TitleBar />
    <main>
      <StorageWarning />
      <PageBoundary key={location}>
        <Suspense fallback={<div className="loading" role="status">正在打开…</div>}>
          <View page={page} record={record} />
        </Suspense>
      </PageBoundary>
    </main>
    <footer><Ornament size={11} />本应用的解读仅供参考，请结合实际情况独立判断。<Ornament size={11} /></footer>
    {notice && <div className="notice" role="status">{notice}</div>}
  </div>
}
