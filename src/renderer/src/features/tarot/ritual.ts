import { deck, type TarotCard } from '../../../../domain/data/tarot-deck'
import { spreads, type Draw, type draw } from '../../../../domain/oracle'

export const fanCount = 30

export interface Intention {
  question: string
  spread: number
  allow?: boolean
}

export type Setup = { phase: 'ask', intention: Intention }
export type Mixing = {
  phase: 'mixing' | 'ready'
  intention: Intention
  pile: TarotCard[]
  chance: number
  operation: '洗牌' | '切牌'
}
export type Picking = {
  phase: 'draw' | 'placing'
  intention: Intention
  chance: number
  pile: TarotCard[]
  picks: Draw[]
}
export type Revealing = {
  phase: 'reveal' | 'complete'
  intention: Intention
  picks: Draw[]
  turned: number[]
}
export type Ritual = Setup | Mixing | Picking | Revealing

export function start(question = '', spreadName = ''): Setup {
  const spread = Math.max(0, spreads.findIndex(item => item.name === spreadName))
  return { phase: 'ask', intention: { question, spread } }
}

export type Action =
  | { type: 'edit', patch: Partial<Intention> }
  | { type: 'shuffle', pile: TarotCard[], chance: number }
  | { type: 'cut', pile: TarotCard[] }
  | { type: 'settle' }
  | { type: 'begin' }
  | { type: 'take', result: ReturnType<typeof draw> }
  | { type: 'reveal', index?: number }
  | { type: 'restart' }
  | { type: 'reset' }

// Random draws and timers belong to the controller. Replaying the same action
// here never consumes another card or rolls a new orientation.
export function transition(state: Ritual, action: Action): Ritual {
  const { intention } = state
  const { slots } = spreads[intention.spread]
  switch (action.type) {
    case 'edit': {
      if (state.phase !== 'ask') return state
      const next = { ...intention, ...action.patch }
      return spreads[next.spread] ? { phase: 'ask', intention: next } : state
    }
    case 'shuffle':
    case 'cut': {
      let chance: number
      if (state.phase === 'ready') chance = state.chance
      else if (state.phase === 'ask' && action.type === 'shuffle') chance = action.chance
      else return state
      if (!Number.isInteger(chance) || chance < 0 || chance > 100) return state
      if (action.pile.length !== deck.length || new Set(action.pile.map(card => card.id)).size !== deck.length) return state
      return {
        phase: 'mixing', intention, chance, pile: action.pile,
        operation: action.type === 'cut' ? '切牌' : '洗牌'
      }
    }
    case 'settle': {
      if (state.phase === 'mixing') return { ...state, phase: 'ready' }
      if (state.phase !== 'placing') return state
      return state.picks.length === slots.length
        ? { phase: 'reveal', intention, picks: state.picks, turned: [] }
        : { ...state, phase: 'draw' }
    }
    case 'begin':
      return state.phase === 'ready'
        ? { phase: 'draw', intention, chance: state.chance, pile: state.pile, picks: [] }
        : state
    case 'take': {
      if (state.phase !== 'draw') return state
      const { pick, remaining } = action.result
      const index = state.pile.indexOf(pick.card)
      if (pick.slot !== slots[state.picks.length] || index < 0 || index >= fanCount) return state
      // Reject a delayed draw computed against a different deck or slot.
      if (remaining.length !== state.pile.length - 1 ||
          remaining.some((card, i) => card !== state.pile[i < index ? i : i + 1])) return state
      return { ...state, phase: 'placing', pile: remaining, picks: [...state.picks, pick] }
    }
    case 'reveal': {
      if (state.phase !== 'reveal') return state
      const { index } = action
      if (index !== undefined && (!state.picks[index] || state.turned.includes(index))) return state
      const turned = index === undefined ? state.picks.map((_, i) => i) : [...state.turned, index]
      return { ...state, phase: turned.length === slots.length ? 'complete' : 'reveal', turned }
    }
    case 'restart':
      return { phase: 'ask', intention }
    case 'reset':
      return start()
  }
}
