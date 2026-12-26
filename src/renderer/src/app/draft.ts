import { useLayoutEffect, useState } from 'react'

// Each caller owns an in-memory draft. Remounts restore the latest committed
// view, while exiting the app drops unsaved inputs without touching userData.
export function createDraft<T>(initial: T, toDraft: (current: T) => T = value => value) {
  let snapshot = initial
  return function useDraft(override?: T) {
    const state = useState<T>(() => override ?? snapshot)
    useLayoutEffect(() => { snapshot = toDraft(state[0]) }, [state[0]])
    return state
  }
}
