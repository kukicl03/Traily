// Centralized HTTP client for the Engine API (docs/API.md §1). Feature modules call `apiFetch`
// (or the `api.*` shorthands); nothing else in the app calls `fetch` directly.
//
// - Base URL from VITE_API_URL (`config/env.ts`), never hardcoded.
// - JSON in/out by default; `FormData` bodies are sent as multipart (image upload, API.md §4);
//   `responseType: 'blob'` for the PDF report download (API.md §5).
// - Bearer token from a provider that the auth layer registers (phase 2); none until then.
// - Every failure becomes an `ApiError` (see `errors.ts`); 204 resolves to `undefined`.
import { env } from '../config/env'
import { ApiError, errorFromBody } from './errors'

type QueryValue = string | number | boolean | null | undefined
export type QueryParams = Record<string, QueryValue>

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  /** Plain objects are sent as JSON; FormData as multipart. */
  body?: unknown
  /** Appended as a query string; `undefined`, `null` and `''` are skipped. */
  query?: QueryParams
  /** Pass TanStack Query's `signal` so abandoned requests are cancelled. */
  signal?: AbortSignal
  responseType?: 'json' | 'blob'
}

let getAccessToken: () => string | null = () => null

/** Registered once by the auth layer (phase 2) so every request carries the current token. */
export function setAccessTokenProvider(provider: () => string | null) {
  getAccessToken = provider
}

export function buildUrl(path: string, query?: QueryParams): string {
  if (!env.apiUrl) throw new ApiError(0, 'CONFIG_ERROR', 'VITE_API_URL is not configured')
  const url = new URL(env.apiUrl + (path.startsWith('/') ? path : `/${path}`))
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, String(value))
    }
  }
  return url.toString()
}

export async function apiFetch<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { method = 'GET', body, query, signal, responseType = 'json' } = options
  const url = buildUrl(path, query)

  const headers = new Headers({ Accept: responseType === 'blob' ? '*/*' : 'application/json' })
  const token = getAccessToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)

  let payload: BodyInit | undefined
  if (body instanceof FormData) {
    payload = body // the browser sets the multipart boundary
  } else if (body !== undefined) {
    headers.set('Content-Type', 'application/json')
    payload = JSON.stringify(body)
  }

  let response: Response
  try {
    response = await fetch(url, { method, headers, body: payload, signal })
  } catch (cause) {
    // Let TanStack Query see cancellations as cancellations, not as server errors.
    if (signal?.aborted) throw cause
    throw new ApiError(0, 'NETWORK_ERROR', 'Network request failed')
  }

  if (!response.ok) {
    const errorBody = await response.json().catch(() => null)
    throw errorFromBody(response.status, errorBody)
  }

  if (response.status === 204) return undefined as T
  if (responseType === 'blob') return (await response.blob()) as T

  const text = await response.text()
  return (text ? JSON.parse(text) : undefined) as T
}

/** Shorthands that keep call sites in feature `api.ts` modules one line long. */
export const api = {
  get: <T>(path: string, query?: QueryParams, signal?: AbortSignal) => apiFetch<T>(path, { query, signal }),
  post: <T>(path: string, body?: unknown) => apiFetch<T>(path, { method: 'POST', body }),
  put: <T>(path: string, body?: unknown) => apiFetch<T>(path, { method: 'PUT', body }),
  delete: <T = void>(path: string) => apiFetch<T>(path, { method: 'DELETE' }),
}
