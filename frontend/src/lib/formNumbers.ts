// Number inputs of every form: text in, a number out, with the Serbian decimal comma.
import { z } from 'zod'

export const WHOLE = 'Unesite ceo broj.'

/** "2.169" and "2169" → 2169; null when it is not a whole number. */
export function parseInteger(raw: string): number | null {
  const value = raw.trim().replace('−', '-')
  const plain = /^\d{1,3}(\.\d{3})+$/.test(value) ? value.replaceAll('.', '') : value
  return /^-?\d{1,9}$/.test(plain) ? Number(plain) : null
}

/** "14,5" and "14.5" → 14.5; null when it is not a number. */
export function parseDecimal(raw: string): number | null {
  const value = raw.trim().replace('−', '-').replace(',', '.')
  return /^-?\d{1,9}(\.\d+)?$/.test(value) ? Number(value) : null
}

interface NumberRule {
  missing: string
  /** Text that is not a number (or not a whole one). */
  invalid: string
  parse: (raw: string) => number | null
  check: (value: number) => string | undefined
}

export const number = ({ missing, invalid, parse, check }: NumberRule) =>
  z.string().transform((raw, ctx) => {
    const value = raw.trim() === '' ? null : parse(raw)
    const message = raw.trim() === '' ? missing : value === null ? invalid : check(value)
    if (message === undefined && value !== null) return value
    ctx.addIssue({ code: 'custom', message: message ?? invalid })
    return z.NEVER
  })

// An empty part counts as zero; both parts empty is "missing" below.
const timePart = (max: number, message: string) =>
  number({
    missing: '',
    invalid: WHOLE,
    parse: parseInteger,
    check: (v) => (v < 0 || v > max ? message : undefined),
  })
const orZero = (part: ReturnType<typeof timePart>) => z.preprocess((v) => (v === '' ? '0' : v), part) as unknown as typeof part

/** Hours and minutes; `missing` when both are empty or zero. */
export const duration = (missing: string) =>
  z
    .object({ hours: orZero(timePart(9999, 'Proverite broj sati.')), minutes: orZero(timePart(59, 'Minuti idu od 0 do 59.')) })
    .refine((d) => d.hours * 60 + d.minutes > 0, { path: ['hours'], message: missing })

/** 14.5 → "14,5", as it is typed. */
export const shown = (n: number) => String(n).replace('.', ',')

/** 375 → { hours: "6", minutes: "15" }; no minutes stay empty. */
export const shownDuration = (minutes: number) => ({
  hours: shown(Math.floor(minutes / 60)),
  minutes: minutes % 60 ? shown(minutes % 60) : '',
})
