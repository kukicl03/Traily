// Number and date formatting for Serbian (Latin script).
const LOCALE = 'sr-Latn-RS'

const decimal1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 })
const integer = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 })

export const formatKm = (km: number) => decimal1.format(km)
export const formatInt = (n: number) => integer.format(n)
export const formatDecimal = (n: number) => decimal1.format(n)

/** 360 -> "6 h", 315 -> "5 h 15 min", 45 -> "45 min". */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m} min`
  return m === 0 ? `${h} h` : `${h} h ${m} min`
}

const dayFormat = new Intl.DateTimeFormat(LOCALE, { weekday: 'short', day: 'numeric', month: 'numeric' })
const timeFormat = new Intl.DateTimeFormat(LOCALE, { hour: '2-digit', minute: '2-digit' })
const dateFormat = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'numeric', year: 'numeric' })

/** "2026-12-16" -> "sre 16. 12." (parsed as a calendar date, not shifted by time zone). */
export function formatDay(isoDate: string): string {
  const [y, mo, d] = isoDate.split('-').map(Number)
  return dayFormat.format(new Date(y, mo - 1, d))
}

export const formatTime = (iso: string) => timeFormat.format(new Date(iso))
export const formatDate = (iso: string) => dateFormat.format(new Date(iso))

/** Serbian plural forms: 1 staza, 2-4 staze, 5+ staza (with the 11-14 exception). */
export function plural(n: number, one: string, few: string, many: string): string {
  const mod10 = n % 10
  const mod100 = n % 100
  if (mod10 === 1 && mod100 !== 11) return one
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few
  return many
}
