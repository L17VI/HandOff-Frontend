import type { Equipment } from './equipment'

export interface DateRange {
  start: string
  end: string
}

// Календарные даты храним без часового пояса. UTC используется только для арифметики дней.
export function addDays(date: string, days: number) {
  const value = new Date(`${date}T12:00:00Z`)
  value.setUTCDate(value.getUTCDate() + days)
  return value.toISOString().slice(0, 10)
}

export function formatDay(
  date: string,
  options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' },
) {
  return new Intl.DateTimeFormat('ru', { ...options, timeZone: 'UTC' }).format(
    new Date(`${date}T12:00:00Z`),
  )
}

export function formatPeriod({ start, end }: DateRange) {
  if (!start && !end) {
    return 'Выберите даты'
  }
  if (!start) {
    return `До ${formatDay(end)}: выберите получение`
  }
  if (!end) {
    return `${formatDay(start)}: выберите возврат`
  }
  if (start === end) {
    return formatDay(start)
  }
  return start.slice(0, 7) === end.slice(0, 7)
    ? `${Number(start.slice(-2))}–${formatDay(end)}`
    : `${formatDay(start)} – ${formatDay(end)}`
}

export function defaultRange() {
  const today = new Date().toISOString().slice(0, 10)
  return { start: addDays(today, 2), end: addDays(today, 4) }
}
export function isRangeAvailable(item: Equipment, range: DateRange) {
  return Boolean(
    range.start && range.end && range.start <= range.end && item.status === 'available',
  )
}
