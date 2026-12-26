import { useSyncExternalStore } from 'react'

const motion = window.matchMedia('(prefers-reduced-motion: reduce)')

function subscribe(refresh: () => void) {
  motion.addEventListener('change', refresh)
  return () => motion.removeEventListener('change', refresh)
}

export function useReducedMotion() {
  return useSyncExternalStore(subscribe, () => motion.matches)
}
