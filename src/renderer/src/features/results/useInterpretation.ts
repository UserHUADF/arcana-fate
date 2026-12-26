import { useEffect, useRef, useState } from 'react'
import type { Reading } from '../../../../domain/record'
import { promptFor } from '../../../../domain/reading'
import { message, patchReading, update, useApp } from '../../state'

interface Run { id: string, off(): void }

export function useInterpretation(record: Reading) {
  const [stream, setStream] = useState<string | null>(null)
  const [info, setInfo] = useState('')
  const active = useRef<Run | null>(null)

  function cancel() {
    const current = active.current
    if (!current) return
    active.current = null
    current.off()
    void window.api.cancel(current.id).catch(() => {})
  }

  useEffect(() => cancel, [])

  function stop() {
    cancel()
    setStream(null)
    setInfo('已停止解读')
  }

  async function interpret() {
    if (active.current) return
    if (!useApp.getState().ai.model) {
      setInfo('请先在设置中保存 AI 接口和模型。本地解读无需联网。')
      return
    }
    setInfo('')
    setStream('')
    const id = crypto.randomUUID()
    let response = ''
    const off = window.api.onToken((token, requestId) => {
      if (requestId !== id || active.current?.id !== id) return
      response += token
      setStream(response)
    })
    active.current = { id, off }
    try {
      await window.api.interpret(promptFor(record), id)
      const state = useApp.getState()
      if (active.current?.id !== id || state.result?.id !== record.id || state.closing) return
      if (!response.trim()) throw new Error('未收到完整解读，请重试')
      update({ result: { ...state.result, ai: response } })
      if (state.history.some(item => item.id === record.id)) {
        void patchReading(record.id, { ai: response })
      }
    } catch (error) {
      if (active.current?.id === id) setInfo(message(error))
    } finally {
      if (active.current?.id === id) {
        off()
        active.current = null
        setStream(null)
      }
    }
  }

  return { busy: stream !== null, text: stream ?? record.ai ?? '', info, stop, interpret }
}
