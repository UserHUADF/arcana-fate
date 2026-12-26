import { searchable } from '../../../../domain/reading'
import type { Reading } from '../../../../domain/record'

export const archiveKinds = ['全部', '八字排盘', '六爻起卦', '塔罗占卜'] as const

export interface ArchiveFilters {
  query: string
  favorite: boolean
  kind: typeof archiveKinds[number]
}

export const noFilters: ArchiveFilters = { query: '', favorite: false, kind: '全部' }

const clock = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
})

export function timestamp(record: Reading) {
  return clock.format(record.time).replaceAll('/', '-')
}

export function preview(record: Reading) {
  switch (record.kind) {
    case '八字排盘': {
      const { pillars, master, strength } = record.data
      return pillars.map(p => p.text).join(' ') + ' · ' + pillars[2].text[0] + master + '日主' + strength
    }
    case '六爻起卦': {
      const { original, changed, lines } = record.data
      const moving = lines.filter(line => line.moving).length
      if (!moving) return original.name + ' · 六爻皆静'
      return original.name + ' → ' + changed.name + ' · ' + moving + ' 个动爻'
    }
    case '塔罗占卜': {
      const names = record.cards.map(pick => pick.card.nameZh + (pick.reversed ? '（逆）' : ''))
      return (record.spread === record.title ? '' : record.spread + ' · ') + names.join('、')
    }
  }
}

// Record edits produce new objects. Cache the text until a record is
// replaced, without retaining deleted readings in a separate search index.
const index = new WeakMap<Reading, string>()

function normalize(text: string) {
  return text.normalize('NFKC').trim().toLowerCase()
}

function indexedText(record: Reading) {
  let text = index.get(record)
  if (text === undefined) {
    text = normalize([searchable(record), preview(record), timestamp(record)].join(' '))
    index.set(record, text)
  }
  return text
}

export function filterArchive(history: readonly Reading[], filters: ArchiveFilters) {
  const terms = normalize(filters.query).split(/\s+/u).filter(Boolean)
  return history.filter(record =>
    (filters.kind === '全部' || filters.kind === record.kind) &&
    (!filters.favorite || record.favorite) &&
    terms.every(term => indexedText(record).includes(term))
  )
}
