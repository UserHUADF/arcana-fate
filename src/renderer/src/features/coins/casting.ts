import type { Toss } from '../../../../domain/oracle'

export interface Casting {
  question: string
  values: Toss[]
  current: Toss | null
  mode: 'single' | 'auto' | null
}

export type CastingAction =
  | { type: 'question', text: string }
  | { type: 'start', coins: Toss, mode: 'single' | 'auto' }
  | { type: 'finish', next?: Toss }
  | { type: 'reset' }

export function emptyCasting(question = ''): Casting {
  return { question, values: [], current: null, mode: null }
}

export function advanceCasting(state: Casting, action: CastingAction): Casting {
  switch (action.type) {
    case 'question':
      return state.mode || state.values.length ? state : { ...state, question: action.text }
    case 'reset':
      return emptyCasting(state.question)
    case 'start':
      if (!state.question.trim() || state.mode || state.values.length >= 6) return state
      return { ...state, current: action.coins, mode: action.mode }
    case 'finish': {
      if (!state.current || !state.mode || state.values.length >= 6) return state
      const values = [...state.values, state.current]
      if (state.mode === 'auto' && values.length < 6 && action.next) {
        return { ...state, values, current: action.next }
      }
      return { ...state, values, current: null, mode: null }
    }
  }
}
