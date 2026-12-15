// Client-side validation, mirroring the Engine (backend/app/utils/validation.py,
// user_validation.py) so most mistakes are caught before a request. The server stays the
// authority: its VALIDATION_ERROR / CONFLICT fields are mapped onto the same inputs.
import { z } from 'zod'
import type { Gender } from '../../types/api'

/** Same pattern as the Engine's EMAIL_RE. */
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

export const PASSWORD_HINT = 'Najmanje 8 znakova, bar jedno slovo i jedna cifra.'

const email = z
  .string()
  .trim()
  .min(1, 'Unesite email adresu.')
  .max(255, 'Email adresa može imati najviše 255 znakova.')
  .regex(EMAIL_RE, 'Unesite ispravnu email adresu, npr. ana@primer.rs.')

const text = (missing: string, max: number) =>
  z.string().trim().min(1, missing).max(max, `Najviše ${max} znakova.`)

/** Today as YYYY-MM-DD in the user's time zone (for "not in the future" and the date input's max). */
export function todayIso(now = new Date()): string {
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 10)
}

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [y, m, d] = value.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d))
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d && y >= 1900
}

export const loginSchema = z.object({
  email,
  // Login checks only presence: the policy applies when a password is set, not when it is used.
  password: z.string().min(1, 'Unesite lozinku.'),
})
export type LoginValues = z.infer<typeof loginSchema>

export const GENDERS = ['male', 'female', 'other'] as const satisfies readonly Gender[]

/** The same on registration and on the profile. */
const personalFields = {
  first_name: text('Unesite ime.', 80),
  last_name: text('Unesite prezime.', 80),
  birth_date: z
    .string()
    .min(1, 'Unesite datum rođenja.')
    .refine(isIsoDate, 'Unesite ispravan datum rođenja.')
    .refine((v) => v <= todayIso(), 'Datum rođenja ne može biti u budućnosti.'),
  gender: z.enum(GENDERS, { error: 'Izaberite pol.' }),
  country: text('Unesite državu.', 80),
  street: text('Unesite ulicu.', 120),
  street_number: text('Unesite broj.', 20),
  email,
}

/** Body of PUT /users/me. */
export const profileSchema = z.object({ ...personalFields, profile_image_url: z.string().nullable() })
export type ProfileValues = z.infer<typeof profileSchema>

export const registerSchema = z
  .object({
    ...personalFields,
    // Whitespace in a password is significant (the Engine does not trim it either).
    password: z
      .string()
      .min(1, 'Unesite lozinku.')
      .min(8, PASSWORD_HINT)
      .refine((v) => /\p{L}/u.test(v) && /\p{Nd}/u.test(v), PASSWORD_HINT),
    password_confirm: z.string().min(1, 'Ponovite lozinku.'),
  })
  .refine((v) => v.password === v.password_confirm, {
    path: ['password_confirm'],
    message: 'Lozinke se ne poklapaju.',
  })
export type RegisterInputValues = z.input<typeof registerSchema>
export type RegisterValues = z.output<typeof registerSchema>

/** Serbian text for server field errors on registration (the server's own wording is not shown). */
export const registerServerMessages: Record<string, string> = {
  first_name: 'Proverite ime (najviše 80 znakova).',
  last_name: 'Proverite prezime (najviše 80 znakova).',
  birth_date: 'Unesite ispravan datum rođenja koji nije u budućnosti.',
  gender: 'Izaberite pol.',
  country: 'Proverite državu (najviše 80 znakova).',
  street: 'Proverite ulicu (najviše 120 znakova).',
  street_number: 'Proverite broj (najviše 20 znakova).',
  email: 'Unesite ispravnu email adresu.',
  password: PASSWORD_HINT,
}

export const loginServerMessages: Record<string, string> = {
  email: 'Unesite ispravnu email adresu.',
  password: 'Unesite lozinku.',
}
