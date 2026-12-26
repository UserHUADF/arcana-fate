import { Lunar, Solar } from 'lunar-typescript'
import { branches, monthDays, months, pad, type Birth } from '../../../../domain/calendar'

export const initialBirth: Birth = {
  name: '', gender: '男', lunar: false, year: 1995, month: 1, day: 1, hour: 12, minute: 0
}

export const hourBranch = (hour: number) => Math.floor((hour + 1) % 24 / 2)
export const branchRange = (index: number) => pad((index * 2 + 23) % 24) + ':00 – ' + pad(index * 2) + ':59'
export const branchTitle = (index: number) => branches[index] + '时　' + branchRange(index)
export const range = (count: number, start = 0) => Array.from({ length: count }, (_, i) => start + i)

export function changeBirth(birth: Birth, patch: Partial<Birth>) {
  const next = { ...birth, ...patch }
  if (next.month < 0 && !months(next.year, next.lunar).includes(next.month)) next.month *= -1
  next.day = Math.min(next.day, monthDays(next))
  return next
}

export function alternateDate({ year, month, day, lunar }: Birth) {
  if (lunar) return '公历 ' + Lunar.fromYmd(year, month, day).getSolar().toYmd()
  const date = Solar.fromYmd(year, month, day).getLunar()
  return '农历 ' + date.getYearInGanZhi() + '年' + date.getMonthInChinese() + '月' + date.getDayInChinese()
}
