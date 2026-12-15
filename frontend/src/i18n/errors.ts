// Serbian messages for API errors. Server `message` / `fields` text mixes English and Serbian, so
// it is never shown: we map by `code` (and, for forms, by field name) with Serbian fallbacks.
import { isApiError } from '../api/errors'
import type { ApiErrorCode } from '../api/errors'

const codeMessage: Record<ApiErrorCode, string> = {
  VALIDATION_ERROR: 'Neka polja nisu ispravno popunjena. Proverite označena polja.',
  UNAUTHORIZED: 'Sesija je istekla. Prijavite se ponovo.',
  INVALID_CREDENTIALS: 'Pogrešan email ili lozinka.',
  FORBIDDEN: 'Nemate dozvolu za ovu radnju.',
  NOT_FOUND: 'Traženi sadržaj ne postoji ili je uklonjen.',
  CONFLICT: 'Ova radnja je u sukobu sa postojećim podacima.',
  ACCOUNT_LOCKED: 'Nalog je privremeno zaključan zbog previše neuspelih prijava.',
  NOT_IMPLEMENTED: 'Funkcija još nije dostupna.',
  SERVICE_UNAVAILABLE: 'Servis trenutno nije dostupan. Pokušajte ponovo kasnije.',
  NETWORK_ERROR: 'Server nije dostupan. Proverite vezu i pokušajte ponovo.',
  CONFIG_ERROR: 'Aplikacija nije podešena za povezivanje sa serverom.',
  UNKNOWN_ERROR: 'Došlo je do neočekivane greške. Pokušajte ponovo.',
}

const FALLBACK = codeMessage.UNKNOWN_ERROR

/** One Serbian sentence for any thrown value. */
export function errorMessage(error: unknown): string {
  return isApiError(error) ? codeMessage[error.code] : FALLBACK
}

/** Generic per-field message when a form has no specific mapping for a server field error. */
export const FIELD_FALLBACK = 'Proverite vrednost ovog polja.'

/**
 * Maps `VALIDATION_ERROR.fields` to Serbian messages per field, for `setError` in forms.
 * `messages` gives the Serbian text for known fields (server wording is ignored on purpose);
 * other fields get FIELD_FALLBACK. Returns an empty object for non-validation errors.
 */
export function fieldErrors(error: unknown, messages: Record<string, string> = {}): Record<string, string> {
  if (!isApiError(error) || (error.code !== 'VALIDATION_ERROR' && error.code !== 'CONFLICT')) return {}
  const out: Record<string, string> = {}
  for (const field of Object.keys(error.fields)) out[field] = messages[field] ?? FIELD_FALLBACK
  return out
}
