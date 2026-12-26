import { useEffect, useState } from 'react'
import { almanac } from '../../../domain/calendar'

// The date can change while the machine is asleep or after a time-zone change.
export function useToday() {
  const [today, setToday] = useState(() => almanac(new Date()))
  useEffect(() => {
    const refresh = () => {
      const now = new Date()
      const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
        .map(value => String(value).padStart(2, '0')).join('-')
      setToday(previous => previous.solar === date ? previous : almanac(now))
    }
    const timer = window.setInterval(refresh, 30_000)
    window.addEventListener('focus', refresh)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', refresh)
    }
  }, [])
  return today
}
