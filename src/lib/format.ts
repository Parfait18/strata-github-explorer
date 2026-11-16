const compactNumber = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })
const fullNumber = new Intl.NumberFormat('en')
const monthYear = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' })
const fullDate = new Intl.DateTimeFormat('en', { dateStyle: 'medium' })
const clockTime = new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' })
const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

/** 1234 -> "1.2K". Used where space is tight; the exact value goes in a title or sr-only text. */
export function formatCompactNumber(value: number): string {
  return compactNumber.format(value)
}

export function formatNumber(value: number): string {
  return fullNumber.format(value)
}

export function isValidDate(value: Date): boolean {
  return !Number.isNaN(value.getTime())
}

export function formatMonthYear(value: Date): string {
  return monthYear.format(value)
}

export function formatFullDate(value: Date): string {
  return fullDate.format(value)
}

export function formatClockTime(value: Date): string {
  return clockTime.format(value)
}

const UNITS: Array<[Intl.RelativeTimeFormatUnit, number]> = [
  ['year', 365 * 24 * 3600],
  ['month', 30 * 24 * 3600],
  ['week', 7 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60],
]

/** "3 days ago", "last month", "in 12 minutes". `now` is injectable for tests. */
export function formatRelativeTime(value: Date, now: Date = new Date()): string {
  const seconds = Math.round((value.getTime() - now.getTime()) / 1000)
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size) return relative.format(Math.round(seconds / size), unit)
  }
  return seconds >= 0 ? 'in under a minute' : 'just now'
}

/** Pluralises an English noun for a count: (1, 'repository', 'repositories'). */
export function pluralize(count: number, singular: string, plural: string): string {
  return `${formatNumber(count)} ${count === 1 ? singular : plural}`
}
