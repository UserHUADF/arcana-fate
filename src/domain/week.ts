import { Solar } from 'lunar-typescript'
import { pad } from './calendar'

export const firstDate = '1900-01-01'
export const lastDate = '2100-12-31'

export function localDate(text: string) {
  const [year, month, day] = text.split('-').map(Number)
  return new Date(year, month - 1, day, 12)
}

export function moveDate(text: string, offset: number) {
  const date = localDate(text)
  date.setDate(date.getDate() + offset)
  return [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join('-')
}

export function calendarWeek(text: string) {
  const monday = -((localDate(text).getDay() + 6) % 7)
  return Array.from({ length: 7 }, (_, index) => {
    const date = moveDate(text, monday + index)
    const solar = Solar.fromDate(localDate(date))
    const lunar = solar.getLunar()
    const label = lunar.getDay() === 1 ? lunar.getMonthInChinese() + '月' : lunar.getDayInChinese()
    return {
      date, week: solar.getWeekInChinese(), day: solar.getDay(),
      label: lunar.getJieQi() || label,
      disabled: date < firstDate || date > lastDate
    }
  })
}
