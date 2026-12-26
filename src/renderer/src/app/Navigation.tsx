import { Archive, BookOpen, CalendarDays, Coins, Layers3, Moon, Orbit, Settings2, Sun, Volume2, VolumeX } from 'lucide-react'
import { go, pages, prefer, useApp, type Page } from '../state'
import { useToday } from './today'

const entries = {
  '八字排盘': Orbit,
  '六爻起卦': Coins,
  '今日黄历': CalendarDays,
  '仪式占卜': Layers3,
  '78张牌典': BookOpen,
  '占卜档案': Archive,
  '设置': Settings2
} satisfies Record<Page, typeof Orbit>

function Brand() {
  return <div className="brand">
    <svg viewBox="-26 -26 52 52" fill="none" stroke="currentColor" strokeWidth="1.1" aria-hidden="true">
      <circle r="18.5" strokeDasharray=".9 2.1" />
      <path fill="currentColor" stroke="none" d="M-4-15A16 16 0 1 0 13 9A16 16 0 0 1-4-15" />
      <ellipse rx="25" ry="7.5" transform="rotate(-32)" />
      <g transform="translate(5 -5)" fill="currentColor" stroke="none">
        <path d="M0-14 1.8-2 11 0 1.8 2 0 14-1.8 2-11 0-1.8-2Z" />
        <path d="M-6-6 0-2 6-6 2 0 6 6 0 2-6 6-2 0Z" />
        <circle r="1.5" fill="var(--side)" />
      </g>
      <path d="M-17-21v8m-4-4h8M17 11v8m-4-4h8" />
      <circle cx="18" cy="-19" r="1" fill="currentColor" />
    </svg>
    <div>星宿秘境<small>Arcana &amp; Fate</small></div>
  </div>
}

function NavItem({ page }: { page: Page }) {
  const selected = useApp(state => state.page === page)
  const count = useApp(state => page === '占卜档案' ? state.history.length : 0)
  const Icon = entries[page]
  const mac = window.api.platform === 'darwin'
  const digit = pages.indexOf(page) + 1
  return <button aria-label={page} aria-keyshortcuts={(mac ? 'Meta+' : 'Control+') + digit}
    title={page + '　' + (mac ? '⌘' : 'Ctrl+') + digit} aria-current={selected ? 'page' : undefined}
    onClick={() => go(page)}>
    <Icon aria-hidden /><span>{page === '78张牌典' ? '78 张牌典' : page}</span>
    {count > 0 && <small title={count + ' 条档案'}>{count > 99 ? '99+' : count}</small>}
  </button>
}

export function Navigation() {
  return <aside className="sidebar">
    <Brand />
    <nav aria-label="主要功能">
      <div className="nav-group" role="group" aria-label="东方命理">
        <div className="nav-label">东方命理</div>
        <NavItem page="八字排盘" />
        <NavItem page="六爻起卦" />
        <NavItem page="今日黄历" />
      </div>
      <div className="nav-group" role="group" aria-label="塔罗占卜">
        <div className="nav-label">塔罗占卜</div>
        <NavItem page="仪式占卜" />
        <NavItem page="78张牌典" />
      </div>
      <div className="nav-group nav-tools">
        <NavItem page="占卜档案" />
        <NavItem page="设置" />
      </div>
    </nav>
  </aside>
}

export function TitleBar() {
  const sound = useApp(state => state.sound)
  const paper = useApp(state => state.theme === 'paper')
  const today = useToday()
  return <header className="title-bar">
    <button className="today-link" onClick={() => go('今日黄历')} title="查看今日黄历">
      <CalendarDays aria-hidden />
      <time dateTime={today.solar}>{today.solar.replaceAll('-', '.')}</time>
      {today.week}
      <span>农历{today.lunar.split('年').at(-1)}　·　{today.term}</span>
    </button>
    <div className="bar-tools">
      <button className="icon" aria-label="音效" title={sound ? '关闭音效' : '开启音效'} aria-pressed={sound}
        onClick={() => void prefer({ sound: !sound })}>{sound ? <Volume2 /> : <VolumeX />}</button>
      <button className="icon" aria-label="切换主题" title={paper ? '切换到暗夜星盘' : '切换到羊皮纸典藏'}
        onClick={() => void prefer({ theme: paper ? 'night' : 'paper' })}>{paper ? <Moon /> : <Sun />}</button>
    </div>
  </header>
}
