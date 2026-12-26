import { useEffect } from 'react'
import { go, pages, readingSaved, returnToReading, saveResult, useApp } from '../state'

export function useShortcuts() {
  useEffect(() => {
    const mac = window.api.platform === 'darwin'
    function onKey(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.repeat || event.shiftKey ||
          document.querySelector('dialog[open]')) return
      const { page, closing, result, history, storageError, returnRoute } = useApp.getState()
      if (closing) return
      const key = event.key.toLowerCase()
      if (event.altKey && !event.ctrlKey && !event.metaKey && key === 'arrowleft') {
        if (event.target instanceof HTMLElement && event.target.closest('input,textarea,select,[contenteditable]')) return
        if (result) go(page)
        else if (page === '设置' && returnRoute) returnToReading()
        else return
        event.preventDefault()
        return
      }
      if (event.altKey || (mac ? !event.metaKey || event.ctrlKey : !event.ctrlKey || event.metaKey)) return
      const destination = pages[Number(key) - 1]
      if (destination) {
        event.preventDefault()
        go(destination)
      } else if (key === 'f') {
        const input = document.querySelector<HTMLInputElement>('.workspace input[type="search"]')
        if (!input) return
        event.preventDefault()
        input.focus()
        input.select()
      } else if (key === 's' && result) {
        event.preventDefault()
        if (!storageError && !readingSaved(history, result)) void saveResult(result)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
