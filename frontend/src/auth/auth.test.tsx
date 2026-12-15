// Phase 2: session, login, registration, guards and cache isolation against the route table.
// The Engine is MSW (src/test/server.ts); bodies and codes follow docs/API.md §3 and the
// Engine's auth service. The real Engine was exercised separately with playwright-cli.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse, delay } from 'msw'
import { API, server } from '../test/server'
import { fakeJwt, makeUser, renderApp } from '../test/renderApp'
import { api, apiFetch } from '../api/client'
import { queryKeys } from '../api/queryKeys'
import { tokenStorage } from './tokenStorage'
import type { User } from '../types/api'

vi.mock('../pages/HomePage', () => ({ default: () => <h1>Početna</h1> }))

const err = (status: number, code: string, extra: Record<string, unknown> = {}) =>
  HttpResponse.json({ error: { code, message: 'server text', ...extra } }, { status })

/** GET /auth/me answering for one token, 401 UNAUTHORIZED for any other. */
function meFor(token: string, user: User) {
  return http.get(`${API}/auth/me`, ({ request }) =>
    request.headers.get('Authorization') === `Bearer ${token}` ? HttpResponse.json(user) : err(401, 'UNAUTHORIZED'),
  )
}

async function signedIn(user: User, path = '/') {
  const token = fakeJwt()
  server.use(meFor(token, user))
  tokenStorage.set(token)
  const app = renderApp(path)
  await screen.findByRole('button', { name: `Nalog: ${user.first_name} ${user.last_name}` })
  return { ...app, token }
}

async function fillLogin(user: ReturnType<typeof userEvent.setup>, email: string, password: string) {
  await screen.findByLabelText('Email') // lazy page
  await user.clear(screen.getByLabelText('Email'))
  await user.type(screen.getByLabelText('Email'), email)
  await user.clear(screen.getByLabelText('Lozinka'))
  await user.type(screen.getByLabelText('Lozinka'), password)
}

beforeEach(() => localStorage.clear())
afterEach(() => {
  tokenStorage.clear()
  vi.useRealTimers()
})

describe('prijava', () => {
  it('logs in, stores the token and returns to the safe next target', async () => {
    const author = makeUser({ role: 'author' })
    let body: unknown
    server.use(
      http.post(`${API}/auth/login`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({ access_token: fakeJwt(), user: author })
      }),
    )
    const user = userEvent.setup()
    const app = renderApp('/prijava?next=%2Fstaze%2Fnova')
    await fillLogin(user, '  ana@primer.rs ', 'tajna123')
    await user.click(screen.getByRole('button', { name: 'Prijavi se' }))

    await waitFor(() => expect(app.location()).toBe('/staze/nova'))
    expect(body).toEqual({ email: 'ana@primer.rs', password: 'tajna123' })
    expect(tokenStorage.get()).toBeTruthy()
    expect(await screen.findByRole('heading', { level: 1, name: 'Nova staza' })).toBeTruthy()
  })

  it('ignores an unsafe next target (open redirect)', async () => {
    server.use(http.post(`${API}/auth/login`, () => HttpResponse.json({ access_token: fakeJwt(), user: makeUser() })))
    const user = userEvent.setup()
    const app = renderApp('/prijava?next=%2F%2Fevil.example%2Fx')
    await fillLogin(user, 'ana@primer.rs', 'tajna123')
    await user.click(screen.getByRole('button', { name: 'Prijavi se' }))
    await waitFor(() => expect(app.location()).toBe('/'))
  })

  it('validates on the client before any request', async () => {
    const user = userEvent.setup()
    renderApp('/prijava')
    await user.type(await screen.findByLabelText('Email'), 'ana@primer')
    await user.click(screen.getByRole('button', { name: 'Prijavi se' }))
    const email = screen.getByLabelText('Email')
    expect(email.getAttribute('aria-invalid')).toBe('true')
    expect(document.activeElement).toBe(email)
    expect(screen.getByText(/Unesite ispravnu email adresu/)).toBeTruthy()
    expect(screen.getByText('Unesite lozinku.')).toBeTruthy()
  })

  it('shows invalid credentials with the attempts the server reports, and clears the password', async () => {
    server.use(http.post(`${API}/auth/login`, () => err(401, 'INVALID_CREDENTIALS', { remaining_attempts: 2 })))
    const user = userEvent.setup()
    renderApp('/prijava')
    await fillLogin(user, 'ana@primer.rs', 'pogresna1')
    await user.click(screen.getByRole('button', { name: 'Prijavi se' }))

    expect((await screen.findByRole('alert')).textContent).toContain('Pogrešan email ili lozinka.')
    expect(screen.getByText('Još 2 pokušaja pre privremene blokade prijave.')).toBeTruthy()
    const password = screen.getByLabelText('Lozinka') as HTMLInputElement
    expect(password.value).toBe('')
    expect(document.activeElement).toBe(password)
    expect(tokenStorage.get()).toBeNull()
  })

  it('shows the server lock with a countdown and blocks submit only for the locked address', async () => {
    server.use(http.post(`${API}/auth/login`, () => err(423, 'ACCOUNT_LOCKED', { retry_after_seconds: 900 })))
    const user = userEvent.setup()
    renderApp('/prijava')
    await fillLogin(user, 'ana@primer.rs', 'pogresna3')
    await user.click(screen.getByRole('button', { name: 'Prijavi se' }))

    const band = await screen.findByText('Prijava je privremeno blokirana')
    expect(band.closest('[role="status"]')?.textContent).toMatch(/15:00/)
    const submit = screen.getByRole('button', { name: 'Prijavi se' }) as HTMLButtonElement
    expect(submit.disabled).toBe(true)

    await user.clear(screen.getByLabelText('Email'))
    await user.type(screen.getByLabelText('Email'), 'drugi@primer.rs')
    expect(submit.disabled).toBe(false)
    expect(screen.queryByText('Prijava je privremeno blokirana')).toBeNull()
  })

  it('lifts the lock when the countdown reaches zero', async () => {
    server.use(http.post(`${API}/auth/login`, () => err(423, 'ACCOUNT_LOCKED', { retry_after_seconds: 1 })))
    const user = userEvent.setup()
    renderApp('/prijava')
    await fillLogin(user, 'ana@primer.rs', 'pogresna3')
    await user.click(screen.getByRole('button', { name: 'Prijavi se' }))
    await screen.findByText('Prijava je privremeno blokirana')
    await waitFor(() => expect(screen.queryByText('Prijava je privremeno blokirana')).toBeNull(), { timeout: 3000 })
    expect((screen.getByRole('button', { name: 'Prijavi se' }) as HTMLButtonElement).disabled).toBe(false)
  })

  it.each([
    ['network failure', () => HttpResponse.error(), 'Server nije dostupan.'],
    ['server error', () => err(500, 'INTERNAL_ERROR'), ''],
  ])('reports a %s without leaking server text', async (_, resolver, expected) => {
    server.use(http.post(`${API}/auth/login`, resolver))
    const user = userEvent.setup()
    renderApp('/prijava')
    await fillLogin(user, 'ana@primer.rs', 'tajna123')
    await user.click(screen.getByRole('button', { name: 'Prijavi se' }))
    const alert = await screen.findByRole('alert')
    await waitFor(() => expect(alert.textContent).not.toBe(''))
    expect(alert.textContent).toContain(expected)
    expect(alert.textContent).not.toContain('server text')
  })

  it('shows the expired-session notice from the URL', async () => {
    renderApp('/prijava?sesija=istekla')
    expect(await screen.findByText('Sesija je istekla')).toBeTruthy()
  })
})

describe('registracija', () => {
  async function fillRegister(user: ReturnType<typeof userEvent.setup>, overrides: Record<string, string> = {}) {
    const v = {
      Ime: 'Ana',
      Prezime: 'Petrović',
      'Datum rođenja': '1995-03-02',
      Država: 'Srbija',
      Ulica: 'Njegoševa',
      Broj: '5',
      Email: 'ana@primer.rs',
      Lozinka: 'planina8',
      'Ponovite lozinku': 'planina8',
      ...overrides,
    }
    await screen.findByLabelText('Ime', { exact: true }) // lazy page
    for (const [label, value] of Object.entries(v)) {
      const input = screen.getByLabelText(label, { exact: true })
      await user.clear(input)
      if (value) await user.type(input, value)
    }
    await user.click(screen.getByLabelText('Ženski'))
  }

  it('registers a hiker (no role sent), logs in and follows next', async () => {
    let registered: Record<string, unknown> = {}
    server.use(
      http.post(`${API}/auth/register`, async ({ request }) => {
        registered = (await request.json()) as Record<string, unknown>
        return HttpResponse.json(makeUser(), { status: 201 })
      }),
      http.post(`${API}/auth/login`, () => HttpResponse.json({ access_token: fakeJwt(), user: makeUser() })),
    )
    const user = userEvent.setup()
    const app = renderApp('/registracija?next=%2Fnepostojeca')
    await fillRegister(user, { Ime: '  Ana  ' })
    await user.click(screen.getByRole('button', { name: 'Napravi nalog' }))

    await waitFor(() => expect(app.location()).toBe('/nepostojeca'))
    expect(registered).toEqual({
      first_name: 'Ana',
      last_name: 'Petrović',
      birth_date: '1995-03-02',
      gender: 'female',
      country: 'Srbija',
      street: 'Njegoševa',
      street_number: '5',
      email: 'ana@primer.rs',
      password: 'planina8',
    })
    expect(registered).not.toHaveProperty('role')
    expect(screen.getByRole('button', { name: 'Nalog: Ana Petrović' })).toBeTruthy()
  })

  it('sends the user to login when the automatic login fails', async () => {
    server.use(
      http.post(`${API}/auth/register`, () => HttpResponse.json(makeUser(), { status: 201 })),
      http.post(`${API}/auth/login`, () => HttpResponse.error()),
    )
    const user = userEvent.setup()
    const app = renderApp('/registracija')
    await fillRegister(user)
    await user.click(screen.getByRole('button', { name: 'Napravi nalog' }))
    await waitFor(() => expect(app.location()).toBe('/prijava?registrovan=1'))
    expect(await screen.findByText('Nalog je napravljen. Prijavite se.')).toBeTruthy()
  })

  it('rejects invalid data on the client (password rules, mismatch, future date)', async () => {
    const user = userEvent.setup()
    renderApp('/registracija')
    await fillRegister(user, { Lozinka: 'samoslova', 'Ponovite lozinku': 'drugacija1', 'Datum rođenja': '2999-01-01' })
    await user.click(screen.getByRole('button', { name: 'Napravi nalog' }))
    expect(await screen.findByText('Najmanje 8 znakova, bar jedno slovo i jedna cifra.', { selector: '[id$="-error"], p' })).toBeTruthy()
    expect(screen.getByText('Lozinke se ne poklapaju.')).toBeTruthy()
    expect(screen.getByText('Datum rođenja ne može biti u budućnosti.')).toBeTruthy()
    expect(document.activeElement).toBe(screen.getByLabelText('Datum rođenja'))
  })

  it('maps a duplicate email (409 CONFLICT) to the email field', async () => {
    server.use(http.post(`${API}/auth/register`, () => err(409, 'CONFLICT', { fields: { email: 'Email already registered' } })))
    const user = userEvent.setup()
    renderApp('/registracija')
    await fillRegister(user)
    await user.click(screen.getByRole('button', { name: 'Napravi nalog' }))
    const alert = await screen.findByRole('alert')
    await waitFor(() => expect(alert.textContent).toContain('Nalog sa ovom email adresom već postoji.'))
    const email = screen.getByLabelText('Email')
    expect(email.getAttribute('aria-invalid')).toBe('true')
    expect(document.activeElement).toBe(email)
    expect(within(alert).getByRole('link', { name: 'Prijavite se' })).toBeTruthy()
  })

  it('maps server validation fields to Serbian messages on their inputs', async () => {
    server.use(
      http.post(`${API}/auth/register`, () => err(400, 'VALIDATION_ERROR', { fields: { street_number: 'too long' } })),
    )
    const user = userEvent.setup()
    renderApp('/registracija')
    await fillRegister(user)
    await user.click(screen.getByRole('button', { name: 'Napravi nalog' }))
    expect(await screen.findByText('Proverite broj (najviše 20 znakova).')).toBeTruthy()
    expect(screen.queryByText('too long')).toBeNull()
    expect(document.activeElement).toBe(screen.getByLabelText('Broj'))
  })

  it('reports a network failure', async () => {
    server.use(http.post(`${API}/auth/register`, () => HttpResponse.error()))
    const user = userEvent.setup()
    renderApp('/registracija')
    await fillRegister(user)
    await user.click(screen.getByRole('button', { name: 'Napravi nalog' }))
    const alert = await screen.findByRole('alert')
    await waitFor(() => expect(alert.textContent).toContain('Server nije dostupan.'))
  })
})

describe('sesija', () => {
  it('restores the session from a stored token through GET /auth/me', async () => {
    await signedIn(makeUser())
    expect(screen.getAllByText('Planinar').length).toBeGreaterThan(0)
  })

  it('treats a revoked stored token as anonymous, silently', async () => {
    tokenStorage.set(fakeJwt())
    server.use(http.get(`${API}/auth/me`, () => err(401, 'UNAUTHORIZED')))
    const app = renderApp('/')
    await waitFor(() => expect(tokenStorage.get()).toBeNull())
    expect(app.location()).toBe('/')
    expect(screen.getAllByRole('link', { name: 'Prijava' }).length).toBeGreaterThan(0)
  })

  it('shows a retryable error when the session cannot be checked (server down)', async () => {
    const token = fakeJwt()
    tokenStorage.set(token)
    let up = false
    server.use(
      http.get(`${API}/auth/me`, () => (up ? HttpResponse.json(makeUser({ role: 'author' })) : err(503, 'SERVICE_UNAVAILABLE'))),
    )
    renderApp('/staze/nova')
    const retry = await screen.findByRole('button', { name: /Pokušaj ponovo|Pokušajte ponovo/ }, { timeout: 4000 })
    expect(screen.getByText('Prijava nije proverena')).toBeTruthy()
    expect(tokenStorage.get()).toBe(token)
    up = true
    await userEvent.setup().click(retry)
    expect(await screen.findByRole('heading', { level: 1, name: 'Nova staza' })).toBeTruthy()
  })

  it('ends an expired session once on parallel 401s and returns the user to the same page', async () => {
    const { location } = await signedIn(makeUser({ role: 'author' }), '/staze/nova')
    let calls = 0
    server.use(
      http.get(`${API}/notifications`, async () => {
        calls++
        await delay(10)
        return err(401, 'UNAUTHORIZED')
      }),
    )
    await act(async () => {
      await Promise.allSettled([api.get('/notifications'), api.get('/notifications'), api.get('/notifications')])
    })
    expect(calls).toBe(3)
    await waitFor(() => expect(location()).toBe('/prijava?next=%2Fstaze%2Fnova&sesija=istekla'))
    expect(await screen.findByText('Sesija je istekla')).toBeTruthy()
    expect(tokenStorage.get()).toBeNull()
  })

  it('ignores a late 401 from an older token after a new login', async () => {
    const { token: oldToken, location } = await signedIn(makeUser())
    const newToken = fakeJwt(3600, 2)
    server.use(
      http.post(`${API}/auth/logout`, () => new HttpResponse(null, { status: 204 })),
      http.post(`${API}/auth/login`, () =>
        HttpResponse.json({ access_token: newToken, user: makeUser({ id: 2, first_name: 'Marko', last_name: 'Ilić' }) }),
      ),
    )
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Nalog: Ana Petrović' }))
    await user.click(screen.getAllByRole('button', { name: 'Odjavi se' })[0])
    await user.click((await screen.findAllByRole('link', { name: 'Prijava' }))[0])
    await fillLogin(user, 'marko@primer.rs', 'tajna123')
    await user.click(screen.getByRole('button', { name: 'Prijavi se' }))
    await screen.findByRole('button', { name: 'Nalog: Marko Ilić' })

    server.use(http.get(`${API}/notifications`, () => err(401, 'UNAUTHORIZED')))
    await act(async () => {
      await apiFetch('/notifications', { token: oldToken }).catch(() => undefined)
    })
    expect(tokenStorage.get()).toBe(newToken)
    expect(location()).toBe('/')
  })

  it('expires on the token lifetime even without requests', async () => {
    const user = makeUser()
    const token = fakeJwt(11) // the client ends sessions 10 s before exp
    server.use(meFor(token, user))
    tokenStorage.set(token)
    const app = renderApp('/')
    await screen.findByRole('button', { name: 'Nalog: Ana Petrović' })
    await waitFor(() => expect(app.location()).toBe('/prijava?sesija=istekla'), { timeout: 3000 })
    expect(tokenStorage.get()).toBeNull()
  })

  it('logs out: blocklists the token, clears user data and goes home', async () => {
    const { token, queryClient, location } = await signedIn(makeUser({ role: 'author' }), '/staze/nova')
    queryClient.setQueryData(queryKeys.notifications.all, { items: ['privatno'] })
    let auth: string | null = null
    server.use(
      http.post(`${API}/auth/logout`, ({ request }) => {
        auth = request.headers.get('Authorization')
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Nalog: Ana Petrović' }))
    await user.click(screen.getAllByRole('button', { name: 'Odjavi se' })[0])

    await waitFor(() => expect(location()).toBe('/'))
    expect(auth).toBe(`Bearer ${token}`)
    expect(tokenStorage.get()).toBeNull()
    expect(queryClient.getQueryData(queryKeys.notifications.all)).toBeUndefined()
    expect(queryClient.getQueryData(queryKeys.me.all)).toBeUndefined()
    expect(screen.getAllByRole('link', { name: 'Prijava' }).length).toBeGreaterThan(0)
  })

  it('logs out locally even when the logout request fails', async () => {
    const { location } = await signedIn(makeUser())
    server.use(http.post(`${API}/auth/logout`, () => HttpResponse.error()))
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Nalog: Ana Petrović' }))
    await user.click(screen.getAllByRole('button', { name: 'Odjavi se' })[0])
    await waitFor(() => expect(tokenStorage.get()).toBeNull())
    expect(location()).toBe('/')
  })

  it('clears the previous account’s cached data when another account logs in', async () => {
    const { queryClient } = await signedIn(makeUser())
    queryClient.setQueryData(queryKeys.notifications.all, { items: ['Anino'] })
    server.use(
      http.post(`${API}/auth/logout`, () => new HttpResponse(null, { status: 204 })),
      http.post(`${API}/auth/login`, () =>
        HttpResponse.json({ access_token: fakeJwt(3600, 2), user: makeUser({ id: 2, first_name: 'Marko', last_name: 'Ilić' }) }),
      ),
    )
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Nalog: Ana Petrović' }))
    await user.click(screen.getAllByRole('button', { name: 'Odjavi se' })[0])
    await waitFor(() => expect(tokenStorage.get()).toBeNull())
    queryClient.setQueryData(queryKeys.notifications.all, { items: ['ostatak'] }) // e.g. a late response

    await user.click(screen.getAllByRole('link', { name: 'Prijava' })[0])
    await fillLogin(user, 'marko@primer.rs', 'tajna123')
    await user.click(screen.getByRole('button', { name: 'Prijavi se' }))
    await screen.findByRole('button', { name: 'Nalog: Marko Ilić' })
    expect(queryClient.getQueryData(queryKeys.notifications.all)).toBeUndefined()
    expect((queryClient.getQueryData(queryKeys.me.all) as User).id).toBe(2)
  })
})

describe('zaštićene rute', () => {
  it('sends a guest to login with next, without the expired notice', async () => {
    const app = renderApp('/staze/nova')
    await waitFor(() => expect(app.location()).toBe('/prijava?next=%2Fstaze%2Fnova'))
    expect(await screen.findByRole('heading', { level: 1, name: 'Prijavite se' })).toBeTruthy()
    expect(screen.queryByText('Sesija je istekla')).toBeNull()
  })

  it.each([
    ['hiker', '/staze/nova', false],
    ['hiker', '/admin', false],
    ['author', '/staze/nova', true],
    ['author', '/admin', false],
    ['admin', '/staze/nova', true],
    ['admin', '/admin', true],
  ] as const)('%s on %s → allowed: %s', async (role, path, allowed) => {
    await signedIn(makeUser({ role }), path)
    const h1 = await screen.findByRole('heading', { level: 1 })
    expect(h1.textContent === 'Nemate pristup ovoj stranici').toBe(!allowed)
  })

  it('shows "Objavi stazu" only to users who may create trails', async () => {
    await signedIn(makeUser({ role: 'hiker' }))
    expect(screen.queryAllByRole('link', { name: 'Objavi stazu' })).toHaveLength(0)
  })

  it('shows "Objavi stazu" to an author', async () => {
    await signedIn(makeUser({ role: 'author' }))
    expect(screen.getAllByRole('link', { name: 'Objavi stazu' }).length).toBeGreaterThan(0)
  })

  it('keeps a signed-in user off the login page', async () => {
    const { location } = await signedIn(makeUser(), '/prijava?next=%2Fnepostojeca')
    await waitFor(() => expect(location()).toBe('/nepostojeca'))
  })
})
