const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

const currencyFormatterExact = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/** Formats a rupee amount. Whole amounts print without paise. */
export function formatINR(value: number): string {
  const safe = Number.isFinite(value) ? value : 0
  return Number.isInteger(safe) ? currencyFormatter.format(safe) : currencyFormatterExact.format(safe)
}

/** Compact rupee amount for chart axes: ₹1.2k, ₹1.5L. */
export function formatCompactINR(value: number): string {
  const abs = Math.abs(value)
  if (abs >= 100000) return `₹${trimZero(value / 100000)}L`
  if (abs >= 1000) return `₹${trimZero(value / 1000)}k`
  return `₹${Math.round(value)}`
}

function trimZero(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1)
}

/** Parses user typed money input, tolerating ₹, commas and spaces. */
export function parseAmountInput(value: string): number {
  const cleaned = value.replace(/[^0-9.]/g, '')
  if (!cleaned) return Number.NaN
  const parsed = Number(cleaned)
  return Number.isFinite(parsed) ? Math.round(parsed * 100) / 100 : Number.NaN
}

export function toDate(value: string | Date): Date {
  return value instanceof Date ? value : new Date(value)
}

/** Local YYYY-MM-DD key, so day bucketing never depends on UTC. */
export function dayKey(value: string | Date = new Date()): string {
  const date = toDate(value)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

export function todayKey(): string {
  return dayKey(new Date())
}

export function formatDateLong(value: string | Date): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(toDate(value))
}

export function formatDateWithWeekday(value: string | Date): string {
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(toDate(value))
}

export function formatTime(value: string | Date): string {
  return new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(toDate(value))
}

const weekdayFormatter = new Intl.DateTimeFormat('en-IN', { weekday: 'short' })

export function weekdayShort(value: string | Date): string {
  return weekdayFormatter.format(toDate(value))
}

/** Label for a day group: Today, Yesterday or 13 Jun 2026. */
export function dayLabel(key: string): string {
  const today = todayKey()
  if (key === today) return 'Today'
  const yesterday = dayKey(addDays(new Date(), -1))
  if (key === yesterday) return 'Yesterday'
  const [year, month, day] = key.split('-').map(Number)
  return formatDateLong(new Date(year, (month || 1) - 1, day || 1))
}

/** Converts a YYYY-MM-DD key into an ISO timestamp on that day. */
export function isoFromDateKey(key: string): string {
  const [year, month, day] = key.split('-').map(Number)
  const now = new Date()
  if (!year || !month || !day) return now.toISOString()
  const date = new Date(year, month - 1, day, now.getHours(), now.getMinutes(), now.getSeconds())
  return date.toISOString()
}

export function titleCaseWord(word: string): string {
  if (!word) return ''
  if (!/^[a-zA-Z]/.test(word)) return word
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function uid(prefix = 'id'): string {
  const random =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2) + Date.now().toString(36)
  return `${prefix}_${random}`
}

export function clampNumber(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}
