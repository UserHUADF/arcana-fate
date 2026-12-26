import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { message, notify } from '../state'

interface Props {
  title: string
  action: string
  destructive?: boolean
  children: ReactNode
  close(): void
  confirm(): Promise<void>
}

export function ConfirmDialog({ title, action, destructive, children, close, confirm }: Props) {
  const id = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const [busy, setBusy] = useState(false)
  useLayoutEffect(() => {
    const modal = dialog.current!
    modal.showModal()
    return () => modal.close()
  }, [])

  async function submit() {
    setBusy(true)
    try { await confirm() }
    catch (error) { notify(message(error)) }
    finally { close() }
  }

  return <dialog ref={dialog} className="panel confirm-dialog" aria-labelledby={id}
    aria-describedby={id + '-detail'} onCancel={event => {
      event.preventDefault()
      if (!busy) close()
    }}>
    <h2 id={id}>{title}</h2>
    <p id={id + '-detail'}>{children}</p>
    <div>
      <button className="secondary" disabled={busy} onClick={close}>取消</button>
      <button className={destructive ? 'chip danger' : 'primary'} disabled={busy} onClick={submit}>{action}</button>
    </div>
  </dialog>
}
