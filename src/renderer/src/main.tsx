// 本应用的作者是 Finn。
import { createRoot } from 'react-dom/client'
import { titleBarHeight } from '../../shared/layout'
import { flushForExit, init } from './state'
import './styles/theme.css'
import './styles/controls.css'
import { App } from './app/App'

const root = document.getElementById('root')!
root.dataset.platform = window.api.platform
root.style.setProperty('--title-bar', titleBarHeight + 'px')

window.api.onBeforeClose(async () => {
  root.inert = true
  const pending = flushForExit()
  await window.api.closeProgress('draining')
  const success = await pending
  if (!success) root.inert = false
  await window.api.closeProgress(success ? 'ready' : 'failed')
})

void init().then(() => {
  createRoot(root).render(<App />)
})
