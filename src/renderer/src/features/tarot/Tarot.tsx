import { useEffect, useLayoutEffect } from 'react'
import { useReducedMotion } from '../../app/motion'
import { create } from 'zustand'
import { cut, draw, shuffle, spreads } from '../../../../domain/oracle'
import { questionFor } from '../../../../domain/reading'
import { tarotRecord } from '../../../../domain/record'
import { play } from '../../engine/audio'
import { showResult, update, useApp } from '../../state'
import { start, transition, type Action, type Ritual } from './ritual'
import { IntentionForm } from './IntentionForm'
import { RitualTable } from './RitualTable'
import './cards.css'
import './ritual.css'

// Only the mounted view advances the ritual. Its deck and picks stay in memory
// when the reader switches pages, never in preferences or on disk.
const useSession = create<{ ritual: Ritual }>(() => ({ ritual: start() }))

function dispatch(action: Action, sound?: 'shuffle' | 'draw' | 'turn') {
  const current = useSession.getState().ritual
  const ritual = transition(current, action)
  if (ritual === current) return
  useSession.setState({ ritual })
  if (sound) play(sound)
}

export default function Tarot() {
  const ritual = useSession(state => state.ritual)
  const reducedMotion = useReducedMotion()
  const retry = useApp(state => state.retry)
  const reverse = useApp(state => state.reverse)
  const percent = useApp(state => state.percent)
  const closing = useApp(state => state.closing)
  const { intention, phase } = ritual
  const spread = spreads[intention.spread]

  useLayoutEffect(() => {
    if (retry?.kind !== '塔罗占卜') return
    useSession.setState({ ritual: start(questionFor(retry), retry.spread) })
    update({ retry: null })
  }, [retry])

  useEffect(() => {
    if (closing) return
    if (phase !== 'mixing' && phase !== 'placing' && phase !== 'complete') return
    const duration = phase === 'mixing' ? 850 : phase === 'placing' ? 315 : 800
    const handle = window.setTimeout(() => {
      const { page, result } = useApp.getState()
      if (page !== '仪式占卜' || result || useSession.getState().ritual !== ritual) return
      if (ritual.phase === 'complete') {
        const question = intention.question.trim()
        const record = tarotRecord(question || spread.name, spread.name, ritual.picks, question)
        // Clear the completed draw before navigation so remounting cannot resave it.
        useSession.setState({ ritual: start(intention.question, spread.name) })
        showResult(record)
      } else dispatch({ type: 'settle' })
    }, reducedMotion ? 0 : duration)
    return () => window.clearTimeout(handle)
  }, [phase, ritual, intention, reducedMotion, spread, closing])

  const allow = intention.allow ?? reverse
  function mix(split = false) {
    if (ritual.phase === 'ready' && split) {
      dispatch({ type: 'cut', pile: cut(ritual.pile) }, 'shuffle')
    } else if (ritual.phase === 'ready' || ritual.phase === 'ask') {
      dispatch({ type: 'shuffle', pile: shuffle(), chance: allow ? percent : 0 }, 'shuffle')
    }
  }

  function take(index: number) {
    if (ritual.phase !== 'draw') return
    const result = draw(ritual.pile, index, spread.slots[ritual.picks.length], ritual.chance)
    dispatch({ type: 'take', result }, 'draw')
  }

  if (ritual.phase === 'ask') return <IntentionForm intention={intention} allow={allow} percent={percent}
    onEdit={patch => dispatch({ type: 'edit', patch })} onReset={() => dispatch({ type: 'reset' })}
    onStart={() => mix()} />

  return <RitualTable ritual={ritual} onMix={mix} onBegin={() => dispatch({ type: 'begin' })}
    onRestart={() => dispatch({ type: 'restart' })} onTake={take}
    onReveal={index => dispatch({ type: 'reveal', index }, 'turn')} />
}
