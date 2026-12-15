// HTTP error normalization. Every failure from `apiFetch` is an `ApiError`, so UI code only ever
// branches on `status` / `code`, never on raw `fetch` exceptions or server text.

/** Codes from API.md §1 plus three client-side codes. */
export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'INVALID_CREDENTIALS'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'ACCOUNT_LOCKED'
  | 'NOT_IMPLEMENTED'
  | 'SERVICE_UNAVAILABLE'
  /** Client-side: the Engine could not be reached (offline, DNS, CORS, refused). */
  | 'NETWORK_ERROR'
  /** Client-side: VITE_API_URL is missing or invalid. */
  | 'CONFIG_ERROR'
  /** Client-side: an error without the contract's `{ error: {...} }` body (e.g. a proxy 502). */
  | 'UNKNOWN_ERROR'

const KNOWN_CODES = new Set<string>([
  'VALIDATION_ERROR',
  'UNAUTHORIZED',
  'INVALID_CREDENTIALS',
  'FORBIDDEN',
  'NOT_FOUND',
  'CONFLICT',
  'ACCOUNT_LOCKED',
  'NOT_IMPLEMENTED',
  'SERVICE_UNAVAILABLE',
])

export class ApiError extends Error {
  readonly status: number
  readonly code: ApiErrorCode
  /** Per-field validation messages from the server (map them to Serbian, never show raw). */
  readonly fields: Record<string, string>
  /** Extra keys inside `error`, e.g. `remaining_attempts`, `retry_after_seconds` (API.md §3). */
  readonly extra: Record<string, unknown>

  constructor(
    status: number,
    code: ApiErrorCode,
    message: string,
    fields: Record<string, string> = {},
    extra: Record<string, unknown> = {},
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.fields = fields
    this.extra = extra
  }
}

export const isApiError = (e: unknown): e is ApiError => e instanceof ApiError

export const isNotImplemented = (e: unknown) => isApiError(e) && e.code === 'NOT_IMPLEMENTED'

/** Missing, expired or blocklisted token (not a wrong password: that is INVALID_CREDENTIALS). */
export const isUnauthorized = (e: unknown) => isApiError(e) && e.status === 401 && e.code === 'UNAUTHORIZED'

/** Worth retrying automatically: network failures and 5xx, except 501 (a stub never recovers). */
export const isTransient = (e: unknown) =>
  isApiError(e) && (e.code === 'NETWORK_ERROR' || (e.status >= 500 && e.code !== 'NOT_IMPLEMENTED'))

/** Builds an ApiError from a non-2xx response body (already parsed, or null if not JSON). */
export function errorFromBody(status: number, body: unknown): ApiError {
  const err =
    body && typeof body === 'object' && 'error' in body && body.error && typeof body.error === 'object'
      ? (body.error as Record<string, unknown>)
      : null

  if (!err || typeof err.code !== 'string' || !KNOWN_CODES.has(err.code)) {
    return new ApiError(status, 'UNKNOWN_ERROR', `HTTP ${status}`)
  }

  const { code, message, fields, ...extra } = err
  const safeFields: Record<string, string> = {}
  if (fields && typeof fields === 'object') {
    for (const [k, v] of Object.entries(fields)) if (typeof v === 'string') safeFields[k] = v
  }
  return new ApiError(status, code as ApiErrorCode, typeof message === 'string' ? message : code, safeFields, extra)
}
