export interface Birth {
  name: string
  gender: '男' | '女'
  lunar: boolean
  year: number
  month: number
  day: number
  hour: number
  minute: number
}

export const phases = ['木', '火', '土', '金', '水'] as const
export type Phase = typeof phases[number]

function within(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
}

export function isBirthYear(value: unknown): value is number {
  return within(value, 1900, 9999)
}

export function solarMonthDays(year: number, month: number) {
  if (!isBirthYear(year) || !within(month, 1, 12)) return 0
  // 使用 UTC 获取月份天数，避免本机时区和夏令时影响日期。
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

// 旧档保留当时的盘面。读档仅检查输入结构，新排盘再按当年的农历表核对闰月和天数。
export function isBirth(value: unknown): value is Birth {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const { name, gender, lunar, year, month, day, hour, minute } = value as Partial<Birth>
  return typeof name === 'string' && (gender === '男' || gender === '女') &&
    typeof lunar === 'boolean' && isBirthYear(year) && within(month, lunar ? -12 : 1, 12) && month !== 0 &&
    within(day, 1, lunar ? 30 : solarMonthDays(year, month)) &&
    within(hour, 0, 23) && within(minute, 0, 59)
}
