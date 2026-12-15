import { afterEach, describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import { API, server } from '../test/server'
import { apiFetch, api, buildUrl, setAccessTokenProvider } from './client'
import { ApiError, isNotImplemented, isTransient, isUnauthorized } from './errors'
import { errorMessage, fieldErrors } from '../i18n/errors'

afterEach(() => setAccessTokenProvider(() => null))

async function caught(promise: Promise<unknown>): Promise<ApiError> {
  try {
    await promise
  } catch (e) {
    if (e instanceof ApiError) return e
    throw e
  }
  throw new Error('expected the request to fail')
}

describe('buildUrl', () => {
  it('joins the base URL and skips empty query values', () => {
    expect(buildUrl('/trails', { search: 'Midžor', page: 2, difficulty: undefined, author_id: null, sort: '' })).toBe(
      `${API}/trails?search=Mid%C5%BEor&page=2`,
    )
  })
})

describe('apiFetch', () => {
  it('sends the Bearer token from the registered provider', async () => {
    let auth: string | null = null
    server.use(
      http.get(`${API}/auth/me`, ({ request }) => {
        auth = request.headers.get('Authorization')
        return HttpResponse.json({ id: 7 })
      }),
    )
    setAccessTokenProvider(() => 'tok-123')
    await expect(api.get('/auth/me')).resolves.toEqual({ id: 7 })
    expect(auth).toBe('Bearer tok-123')
  })

  it('sends no Authorization header without a token', async () => {
    let auth: string | null = 'unset'
    server.use(
      http.get(`${API}/mountain-ranges`, ({ request }) => {
        auth = request.headers.get('Authorization')
        return HttpResponse.json([])
      }),
    )
    await api.get('/mountain-ranges')
    expect(auth).toBeNull()
  })

  it('turns a page that is not JSON into an ApiError (VITE_API_URL points somewhere else)', async () => {
    server.use(http.get(`${API}/trails`, () => HttpResponse.html('<!doctype html><title>Traily</title>')))
    const error = await caught(api.get('/trails'))
    expect(error.code).toBe('UNKNOWN_ERROR')
    expect(errorMessage(error)).toBe('Došlo je do neočekivane greške. Pokušajte ponovo.')
  })

  it('reports a connection lost in the middle of the answer as a network error', async () => {
    const broken = new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('{"items": ['))
        controller.error(new TypeError('terminated'))
      },
    })
    server.use(http.get(`${API}/trails`, () => new HttpResponse(broken, { headers: { 'Content-Type': 'application/json' } })))
    expect((await caught(api.get('/trails'))).code).toBe('NETWORK_ERROR')
  })

  it('sends JSON bodies and resolves 204 to undefined', async () => {
    let body: unknown
    server.use(
      http.put(`${API}/users/me/password`, async ({ request }) => {
        body = await request.json()
        return new HttpResponse(null, { status: 204 })
      }),
    )
    await expect(api.put('/users/me/password', { current_password: 'a', new_password: 'b' })).resolves.toBeUndefined()
    expect(body).toEqual({ current_password: 'a', new_password: 'b' })
  })

  it('parses the contract error shape, including extra keys', async () => {
    server.use(
      http.post(`${API}/auth/login`, () =>
        HttpResponse.json(
          { error: { code: 'INVALID_CREDENTIALS', message: 'Wrong', fields: {}, remaining_attempts: 2 } },
          { status: 401 },
        ),
      ),
    )
    const err = await caught(api.post('/auth/login', { email: 'a@b.c', password: 'x' }))
    expect(err.status).toBe(401)
    expect(err.code).toBe('INVALID_CREDENTIALS')
    expect(err.extra.remaining_attempts).toBe(2)
    expect(isUnauthorized(err)).toBe(false)
    expect(errorMessage(err)).toBe('Pogrešan email ili lozinka.')
  })

  it('maps validation fields to Serbian messages, never the server text', async () => {
    server.use(
      http.post(`${API}/auth/register`, () =>
        HttpResponse.json(
          { error: { code: 'VALIDATION_ERROR', message: 'Invalid', fields: { email: 'Email is taken.', street: 'x' } } },
          { status: 400 },
        ),
      ),
    )
    const err = await caught(api.post('/auth/register', {}))
    expect(fieldErrors(err, { email: 'Ovaj email je već zauzet.' })).toEqual({
      email: 'Ovaj email je već zauzet.',
      street: 'Proverite vrednost ovog polja.',
    })
  })

  it('recognizes 401 UNAUTHORIZED as an ended session', async () => {
    server.use(
      http.get(`${API}/auth/me`, () =>
        HttpResponse.json({ error: { code: 'UNAUTHORIZED', message: 'Token expired' } }, { status: 401 }),
      ),
    )
    expect(isUnauthorized(await caught(api.get('/auth/me')))).toBe(true)
  })

  it('treats 501 as not implemented and not retryable', async () => {
    server.use(
      http.get(`${API}/trails/popular`, () =>
        HttpResponse.json({ error: { code: 'NOT_IMPLEMENTED', message: 'Not implemented' } }, { status: 501 }),
      ),
    )
    const err = await caught(api.get('/trails/popular', { limit: 10 }))
    expect(isNotImplemented(err)).toBe(true)
    expect(isTransient(err)).toBe(false)
    expect(errorMessage(err)).toBe('Funkcija još nije dostupna.')
  })

  it('normalizes network failures', async () => {
    server.use(http.get(`${API}/trails`, () => HttpResponse.error()))
    const err = await caught(api.get('/trails'))
    expect(err.code).toBe('NETWORK_ERROR')
    expect(err.status).toBe(0)
    expect(isTransient(err)).toBe(true)
  })

  it('normalizes non-contract error bodies (e.g. a proxy 502)', async () => {
    server.use(http.get(`${API}/trails`, () => new HttpResponse('<html>Bad gateway</html>', { status: 502 })))
    const err = await caught(api.get('/trails'))
    expect(err.code).toBe('UNKNOWN_ERROR')
    expect(isTransient(err)).toBe(true)
  })

  it('returns a Blob for binary downloads', async () => {
    server.use(
      http.get(`${API}/admin/reports/5/download`, () =>
        new HttpResponse(new Uint8Array([37, 80, 68, 70]), { headers: { 'Content-Type': 'application/pdf' } }),
      ),
    )
    const blob = await apiFetch<Blob>('/admin/reports/5/download', { responseType: 'blob' })
    expect(blob.size).toBe(4)
  })
})
