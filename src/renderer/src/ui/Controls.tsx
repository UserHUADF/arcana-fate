import type { ReactNode } from 'react'

interface ToggleProps {
  value: boolean
  title: string
  onChange(value: boolean): void
  disabled?: boolean
}

export function Toggle({ value, title, onChange, disabled }: ToggleProps) {
  return <button type="button" className="switch" role="switch" aria-label={title}
    aria-checked={value} onClick={() => onChange(!value)} disabled={disabled}>
    <span />
  </button>
}

export function PageTitle({ title, english, children }: {
  title: string, english: string, children?: ReactNode
}) {
  return <div className="page-title">
    <div>
      <div className="eyebrow" aria-hidden="true">{english}</div>
      <h1>{title}</h1>
    </div>
    {children}
  </div>
}

export function Ornament({ size = 16 }: { size?: number }) {
  return <svg width={size} height={size} aria-hidden="true" viewBox="-12 -12 24 24" fill="currentColor">
    <path d="M0-12Q1-1 9 0Q1 1 0 12Q-1 1-9 0Q-1-1 0-12" />
    <path opacity=".65" d="M-6-6 0-2 6-6 2 0 6 6 0 2 -6 6 -2 0Z" />
  </svg>
}
