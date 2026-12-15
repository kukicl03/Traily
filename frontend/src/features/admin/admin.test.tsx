// The administrator's pages through the whole application, against the routes of docs/API.md §5 (played
// by MSW) and the `admins` events of §8 (played by test/sockets.ts).
import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, delay, http } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { queryKeys } from '../../api/queryKeys'
import { tokenStorage } from '../../auth/tokenStorage'
import { makeRoleRequest, memberApp } from '../../test/member'
import { fakeJwt, makeUser, renderApp } from '../../test/renderApp'
import { API, server } from '../../test/server'
import { sockets } from '../../test/sockets'
import { apiError } from '../../test/trailDetail'
import type { ReportStatus, RoleRequest, User } from '../../types/api'

const admin = makeUser({ id: 1, first_name: 'Ana', last_name: 'Admin', role: 'admin' })
const person = (id: number, overrides: Partial<User> = {}) =>
  makeUser({ id, first_name: `Ime${id}`, last_name: 'Prezime', email: `k${id}@primer.rs`, ...overrides })
const request = (id: number, overrides: Partial<RoleRequest> = {}): RoleRequest =>
  makeRoleRequest('pending', {
    id,
    user: { id: 100 + id, first_name: `Podnosilac${id}`, last_name: 'Kos', email: `p${id}@primer.rs`, profile_image_url: null },
    ...overrides,
  })

/** GET and POST of §5, working, over data the test can change. `sent` holds every change asked for. */
function adminApp(initial: { users?: User[]; requests?: RoleRequest[]; user?: User } = {}) {
  memberApp({ user: initial.user ?? admin })
  const world = {
    users: initial.users ?? [admin, person(2), person(3, { role: 'author' })],
    requests: initial.requests ?? [],
    report: 'pending' as ReportStatus,
    polls: 0,
    file: '%PDF-1.4 demo',
    asked: [] as string[],
    sent: [] as [string, unknown][],
  }
  const page = <T,>(items: T[], url: URL) => {
    const at = Number(url.searchParams.get('page') ?? 1)
    const size = Number(url.searchParams.get('per_page') ?? 20)
    return HttpResponse.json({ items: items.slice((at - 1) * size, at * size), page: at, per_page: size, total: items.length })
  }
  const decide = (id: number, change: Partial<RoleRequest>) => {
    const found = world.requests.find((r) => r.id === id)
    if (!found) return apiError(404, 'NOT_FOUND')
    if (found.status !== 'pending') return apiError(409, 'CONFLICT')
    const decided = { ...found, ...change, decided_at: '2026-12-15T10:00:00+00:00' }
    world.requests = world.requests.map((r) => (r.id === id ? decided : r))
    return HttpResponse.json(decided)
  }
  server.use(
    http.get(`${API}/admin/stats`, () =>
      HttpResponse.json({
        users_total: world.users.length,
        hikers: world.users.filter((u) => u.role === 'hiker').length,
        authors: world.users.filter((u) => u.role === 'author').length,
        trails_total: 42,
      }),
    ),
    http.get(`${API}/authors/top`, () => apiError(501, 'NOT_IMPLEMENTED')),
    http.get(`${API}/admin/users`, ({ request: { url } }) => {
      const at = new URL(url)
      world.asked.push(at.search)
      const role = at.searchParams.get('role')
      const search = at.searchParams.get('search') ?? ''
      return page(
        world.users.filter((u) => (!role || u.role === role) && `${u.first_name} ${u.email}`.includes(search)),
        at,
      )
    }),
    http.delete(`${API}/admin/users/:id`, ({ params }) => {
      world.sent.push([`delete ${params.id}`, undefined])
      world.users = world.users.filter((u) => u.id !== Number(params.id))
      return new HttpResponse(null, { status: 204 })
    }),
    http.get(`${API}/admin/role-requests`, ({ request: { url } }) => {
      const at = new URL(url)
      return page(world.requests.filter((r) => r.status === at.searchParams.get('status')), at)
    }),
    http.post(`${API}/admin/role-requests/:id/approve`, async ({ params }) => {
      world.sent.push([`approve ${params.id}`, undefined])
      await delay(20)
      return decide(Number(params.id), { status: 'approved' })
    }),
    http.post(`${API}/admin/role-requests/:id/reject`, async ({ params, request: sent }) => {
      const body = (await sent.json()) as { reason: string }
      world.sent.push([`reject ${params.id}`, body])
      await delay(20)
      return decide(Number(params.id), { status: 'rejected', rejection_reason: body.reason })
    }),
    http.post(`${API}/admin/reports`, () => {
      world.sent.push(['report', undefined])
      return HttpResponse.json({ report_id: 'r-7' }, { status: 202 })
    }),
    http.get(`${API}/admin/reports/r-7`, () => {
      world.polls += 1
      return HttpResponse.json({ status: world.report })
    }),
    http.get(`${API}/admin/reports/r-7/download`, ({ request: { url, headers } }) => {
      world.sent.push([`download ${new URL(url).search}`, headers.get('Authorization')?.startsWith('Bearer ')])
      return new HttpResponse(world.file, { headers: { 'Content-Type': 'application/pdf' } })
    }),
  )
  return world
}

const user = userEvent.setup()
const pause = (ms: number) => act(() => new Promise<void>((resolve) => setTimeout(resolve, ms)))
const button = (name: string | RegExp) => screen.findByRole('button', { name })
const dialog = (name: string) => screen.findByRole('dialog', { name })
const toasts = () => document.querySelectorAll<HTMLElement>('[data-sonner-toast]')
const menu = () => screen.findByRole('navigation', { name: 'Administracija' })
const requestRows = () => within(screen.getByRole('group', { name: 'Lista zahteva' })).queryAllByRole('listitem')
async function connected() {
  await waitFor(() => expect(sockets).toHaveLength(1))
  act(() => sockets[0].open())
  return sockets[0]
}

afterEach(() => {
  tokenStorage.clear()
  vi.restoreAllMocks()
})

describe('access', () => {
  const pages = ['/admin', '/admin/korisnici', '/admin/zahtevi', '/admin/izvestaji']

  it.each(pages)('%s: a guest is asked to sign in and comes back', async (path) => {
    const { location } = renderApp(path)
    await waitFor(() => expect(location()).toBe(`/prijava?next=${encodeURIComponent(path)}`))
  })

  it.each(['hiker', 'author'] as const)('%s: no page, no menu, no link and no request', async (role) => {
    const calls: string[] = []
    server.events.on('request:start', ({ request: { url } }) => void (url.includes('/admin') && calls.push(url)))
    memberApp({ user: makeUser({ role }) })
    const { router } = renderApp('/admin')
    for (const path of pages) {
      await act(() => router.navigate(path))
      await screen.findByRole('heading', { name: 'Nemate pristup ovoj stranici' })
      expect(screen.queryByRole('navigation', { name: 'Administracija' })).toBeNull()
    }
    await user.click(await button(/^Nalog:/))
    expect(screen.queryByRole('link', { name: 'Administracija' })).toBeNull()
    expect(calls).toEqual([])
    server.events.removeAllListeners()
  })

  it('an administrator gets the link, the four pages and the current one marked', async () => {
    adminApp({ requests: [request(1), request(2)] })
    const { location } = renderApp('/pracene')
    await user.click(await button(/^Nalog:/))
    await user.click(screen.getByRole('link', { name: 'Administracija' }))
    const links = within(await menu())
    expect(links.getAllByRole('link')).toHaveLength(4)
    expect(links.getByRole('link', { name: 'Pregled' }).getAttribute('aria-current')).toBe('page')
    await waitFor(() => expect(links.getByRole('link', { name: /Zahtevi/ }).textContent).toContain('2 na čekanju'))
    await user.click(links.getByRole('link', { name: 'Izveštaji' }))
    await screen.findByRole('heading', { level: 1, name: 'Izveštaji' })
    expect(location()).toBe('/admin/izvestaji')
  })

  it('a 403 from the Engine reads the account again and closes the pages', async () => {
    adminApp()
    server.use(http.get(`${API}/admin/role-requests`, () => apiError(403, 'FORBIDDEN')))
    let reads = 0
    server.use(http.get(`${API}/auth/me`, () => HttpResponse.json(++reads === 1 ? admin : { ...admin, role: 'hiker' })))
    renderApp('/admin')
    await screen.findByRole('heading', { name: 'Nemate pristup ovoj stranici' })
  })

  it('logout clears everything the administrator has seen', async () => {
    adminApp({ requests: [request(1)] })
    server.use(http.post(`${API}/auth/logout`, () => new HttpResponse(null, { status: 204 })))
    const { queryClient, location } = renderApp('/admin')
    await screen.findByText('Podnosilac1 Kos')
    await user.click(await button(/^Nalog:/))
    await user.click(screen.getAllByRole('button', { name: /Odjav/ })[0])
    await waitFor(() => expect(location()).toBe('/'))
    expect(queryClient.getQueriesData({ queryKey: queryKeys.admin.all })).toEqual([])
  })

  it('another account in the same tab sees none of it', async () => {
    adminApp({ requests: [request(1)] })
    const { queryClient } = renderApp('/admin/zahtevi')
    await screen.findByText('Podnosilac1 Kos')
    server.use(http.get(`${API}/auth/me`, () => HttpResponse.json(makeUser({ id: 9, role: 'hiker' }))))
    act(() => {
      queryClient.clear()
      tokenStorage.set(fakeJwt(3600, 9))
    })
    await screen.findByRole('heading', { name: 'Nemate pristup ovoj stranici' })
    expect(screen.queryByText('Podnosilac1 Kos')).toBeNull()
  })
})

describe('overview', () => {
  it('shows the four totals of the Engine and the waiting requests', async () => {
    adminApp({ requests: [request(1)] })
    renderApp('/admin')
    const region = await screen.findByRole('region', { name: 'Platforma u brojkama' })
    await waitFor(() => expect(within(region).getAllByRole('definition').map((d) => d.textContent)).toEqual(['3', '1', '1', '42']))
    expect(within(region).getAllByRole('term').map((t) => t.textContent)).toEqual(['Korisnici', 'Planinari', 'Autori', 'Objavljene staze'])
    await screen.findByText('Podnosilac1 Kos')
    await screen.findByText('Rang lista autora još nije dostupna na serveru.')
  })

  it('501 is said plainly, without invented numbers', async () => {
    memberApp({ user: admin })
    server.use(http.get(`${API}/admin/*`, () => apiError(501, 'NOT_IMPLEMENTED')), http.get(`${API}/authors/top`, () => apiError(501, 'NOT_IMPLEMENTED')))
    renderApp('/admin')
    await screen.findByText('Funkcija još nije dostupna')
    await screen.findByText('Lista zahteva još nije dostupna na serveru.')
    expect(screen.queryAllByRole('definition')).toHaveLength(0)
  })
})

describe('users', () => {
  it('lists name, email, role and date, and no address or birth date', async () => {
    adminApp()
    renderApp('/admin/korisnici')
    const row = (await screen.findByRole('rowheader', { name: /Ime3/ })).closest('tr')!
    expect(row.textContent).toContain('k3@primer.rs')
    expect(within(row).getAllByText('Autor').length).toBeGreaterThan(0)
    expect(document.body.textContent).not.toMatch(/Njegoševa|1995/)
    await screen.findByText('3 korisnika')
  })

  it('search, role and pages are asked from the Engine and kept in the address', async () => {
    const world = adminApp({ users: [admin, ...Array.from({ length: 44 }, (_, i) => person(i + 2))] })
    const { location } = renderApp('/admin/korisnici')
    await user.click(await button('Strana 2'))
    await screen.findByRole('rowheader', { name: /Ime21/ })
    expect(location()).toBe('/admin/korisnici?strana=2')
    await user.selectOptions(screen.getByRole('combobox', { name: 'Uloga' }), 'Planinar')
    await waitFor(() => expect(location()).toBe('/admin/korisnici?uloga=hiker'))
    await user.type(screen.getByRole('searchbox', { name: 'Pretraga korisnika' }), 'Ime4{Enter}')
    await waitFor(() => expect(world.asked.at(-1)).toContain('search=Ime4'))
    expect(world.asked.at(-1)).toContain('role=hiker')
    expect(location()).toBe('/admin/korisnici?q=Ime4&uloga=hiker')
  })

  it('a choice without a match can be undone', async () => {
    adminApp()
    renderApp('/admin/korisnici?q=nema')
    await screen.findByRole('heading', { name: 'Nema korisnika za ovaj izbor' })
    await user.click(await button('Poništi izbor'))
    await screen.findByRole('rowheader', { name: /Ime2/ })
  })

  it('deletes only after a confirmation that names the account, once, and refreshes the lists', async () => {
    const world = adminApp()
    const { queryClient } = renderApp('/admin/korisnici')
    await user.click(await button('Obriši nalog: Ime3 Prezime'))
    const ask = await dialog('Brisanje naloga')
    expect(ask.textContent).toContain('k3@primer.rs')
    expect(ask.textContent).toContain('sve staze koje je korisnik objavio')
    await user.click(within(ask).getByRole('button', { name: 'Odustani' }))
    expect(world.sent).toEqual([])

    const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
    await user.click(await button('Obriši nalog: Ime3 Prezime'))
    await user.dblClick(within(await dialog('Brisanje naloga')).getByRole('button', { name: 'Obriši nalog' }))
    await screen.findByText('Nalog korisnika Ime3 Prezime je obrisan.')
    await waitFor(() => expect(screen.queryByRole('rowheader', { name: /Ime3/ })).toBeNull())
    expect(world.sent).toEqual([['delete 3', undefined]])
    const keys = invalidate.mock.calls.map(([filter]) => filter?.queryKey)
    expect(keys).toContainEqual(queryKeys.admin.allUsers())
    expect(keys).toContainEqual(queryKeys.admin.stats())
  })

  it('does not offer the administrator’s own account (API.md: 403)', async () => {
    adminApp()
    renderApp('/admin/korisnici')
    const row = (await screen.findByRole('rowheader', { name: /Ana Admin/ })).closest('tr')!
    expect(within(row).queryByRole('button')).toBeNull()
    expect(within(row).getByText('Vaš nalog')).toBeTruthy()
  })

  it.each([
    [403, 'FORBIDDEN', 'Server ne dozvoljava brisanje ovog naloga.'],
    [404, 'NOT_FOUND', 'Ovaj nalog više ne postoji.'],
    [500, 'INTERNAL_ERROR', 'Došlo je do neočekivane greške.'],
    [501, 'NOT_IMPLEMENTED', 'Brisanje korisnika još nije dostupno na serveru.'],
  ] as const)('a failed deletion (%s) is explained and the row stays', async (status, code, text) => {
    adminApp()
    server.use(http.delete(`${API}/admin/users/:id`, () => apiError(status, code)))
    renderApp('/admin/korisnici')
    await user.click(await button('Obriši nalog: Ime2 Prezime'))
    const ask = await dialog('Brisanje naloga')
    await user.click(within(ask).getByRole('button', { name: 'Obriši nalog' }))
    await waitFor(() => expect(within(ask).getByRole('alert').textContent).toContain(text))
    expect(screen.getByRole('rowheader', { name: /Ime2/, hidden: true })).toBeTruthy()
  })

  it('a list that does not load can be tried again', async () => {
    adminApp()
    server.use(http.get(`${API}/admin/users`, () => apiError(404, 'NOT_FOUND'), { once: true }))
    renderApp('/admin/korisnici')
    await screen.findByText('Korisnici nisu učitani')
    await user.click(await button('Pokušaj ponovo'))
    await screen.findByRole('rowheader', { name: /Ime2/ })
  })
})

describe('requests for the author role', () => {
  it('shows each state from the Engine, with the reason of a rejection', async () => {
    adminApp({ requests: [request(1), request(2, { status: 'rejected', rejection_reason: 'Prazan dnevnik.', decided_at: '2026-12-03T09:00:00+00:00' })] })
    const { location } = renderApp('/admin/zahtevi')
    await screen.findByText('Podnosilac1 Kos')
    expect(requestRows()).toHaveLength(1)
    await user.click(screen.getByRole('radio', { name: 'Odbijeni' }))
    await screen.findByText('Prazan dnevnik.')
    expect(location()).toBe('/admin/zahtevi?stanje=rejected')
    expect(screen.queryByRole('button', { name: /Odobri zahtev/ })).toBeNull()
    await user.click(screen.getByRole('radio', { name: 'Odobreni' }))
    await screen.findByRole('heading', { name: 'Nema odobrenih zahteva' })
  })

  it('approves once, says so, and refreshes requests, users and totals', async () => {
    const world = adminApp({ requests: [request(1), request(2)] })
    const { queryClient } = renderApp('/admin/zahtevi')
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
    await user.click(await button('Odobri zahtev: Podnosilac1 Kos'))
    const ask = await dialog('Odobravanje zahteva')
    expect(ask.textContent).toContain('p1@primer.rs')
    await user.dblClick(within(ask).getByRole('button', { name: 'Odobri zahtev' }))
    await screen.findByText('Zahtev korisnika Podnosilac1 Kos je odobren.')
    expect(world.sent).toEqual([['approve 1', undefined]])
    await waitFor(() => expect(requestRows()).toHaveLength(1))
    await waitFor(async () => expect((await menu()).textContent).toContain('1 na čekanju'))
    const keys = invalidate.mock.calls.map(([filter]) => filter?.queryKey)
    for (const key of [queryKeys.admin.allRoleRequests(), queryKeys.admin.allUsers(), queryKeys.admin.stats()])
      expect(keys).toContainEqual(key)
  })

  it('a rejection needs a reason: spaces are not one', async () => {
    const world = adminApp({ requests: [request(1)] })
    renderApp('/admin/zahtevi')
    await user.click(await button('Odbij zahtev: Podnosilac1 Kos'))
    const ask = within(await dialog('Odbijanje zahteva'))
    const field = ask.getByRole('textbox', { name: 'Razlog odbijanja' })
    expect(document.activeElement).toBe(field)
    await user.type(field, '   ')
    await user.click(ask.getByRole('button', { name: 'Odbij zahtev' }))
    expect(field.getAttribute('aria-invalid')).toBe('true')
    expect(document.getElementById(field.getAttribute('aria-describedby')!)?.textContent).toBe('Napišite razlog odbijanja.')
    expect(document.activeElement).toBe(field)
    expect(world.sent).toEqual([])

    await user.clear(field)
    await user.type(field, '  Prazan dnevnik. ')
    await user.dblClick(ask.getByRole('button', { name: 'Odbij zahtev' }))
    await screen.findByText('Zahtev korisnika Podnosilac1 Kos je odbijen.')
    expect(world.sent).toEqual([['reject 1', { reason: 'Prazan dnevnik.' }]])
    await screen.findByRole('heading', { name: 'Nijedan zahtev ne čeka odluku' })
  })

  it('a request decided elsewhere in the meantime (409) is explained and the list is read again', async () => {
    const world = adminApp({ requests: [request(1)] })
    renderApp('/admin/zahtevi')
    await user.click(await button('Odobri zahtev: Podnosilac1 Kos'))
    world.requests = [request(1, { status: 'rejected' })]
    const ask = within(await dialog('Odobravanje zahteva'))
    await user.click(ask.getByRole('button', { name: 'Odobri zahtev' }))
    await waitFor(() => expect(ask.getByRole('alert').textContent).toContain('je već odlučeno'))
    await waitFor(() => expect(requestRows()).toHaveLength(0))
  })

  it('501 on a decision: nothing changes and the page says why', async () => {
    adminApp({ requests: [request(1)] })
    server.use(http.post(`${API}/admin/role-requests/:id/approve`, () => apiError(501, 'NOT_IMPLEMENTED')))
    renderApp('/admin/zahtevi')
    await user.click(await button('Odobri zahtev: Podnosilac1 Kos'))
    const ask = within(await dialog('Odobravanje zahteva'))
    await user.click(ask.getByRole('button', { name: 'Odobri zahtev' }))
    await waitFor(() => expect(ask.getByRole('alert').textContent).toContain('Odlučivanje još nije dostupno na serveru.'))
    expect(requestRows()).toHaveLength(1)
  })
})

describe('requests arriving live', () => {
  it('a new one joins the list and the count once, with one toast, and leaves an open dialog alone', async () => {
    const world = adminApp({ requests: [request(1)] })
    renderApp('/admin/zahtevi')
    const socket = await connected()
    await user.click(await button('Odbij zahtev: Podnosilac1 Kos'))
    const ask = within(await dialog('Odbijanje zahteva'))
    await user.type(ask.getByRole('textbox'), 'Pišem razlog')

    world.requests = [request(2), ...world.requests]
    act(() => {
      socket.receive('role_request:created', request(2))
      socket.receive('role_request:created', request(2))
    })
    await waitFor(() => expect(requestRows()).toHaveLength(2))
    await waitFor(() => expect(toasts()).toHaveLength(1))
    expect(within(toasts()[0]).getByRole('link', { name: 'Otvori zahteve', hidden: true }).getAttribute('href')).toBe('/admin/zahtevi')
    expect((ask.getByRole('textbox') as HTMLTextAreaElement).value).toBe('Pišem razlog')
    expect(ask.getByText('Podnosilac1 Kos')).toBeTruthy()
    expect(sockets).toHaveLength(1)
  })

  it('another administrator’s decision removes the row and closes the dialog about it', async () => {
    const world = adminApp({ requests: [request(1)] })
    renderApp('/admin/zahtevi')
    const socket = await connected()
    await user.click(await button('Odobri zahtev: Podnosilac1 Kos'))
    await dialog('Odobravanje zahteva')
    world.requests = [request(1, { status: 'approved' })]
    act(() => socket.receive('role_request:updated', request(1, { status: 'approved' })))
    await screen.findByText(/je upravo odlučio drugi administrator/)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(requestRows()).toHaveLength(0)
    expect(world.sent).toEqual([])
  })

  it('after a reconnection the list is read again, without toasts', async () => {
    const world = adminApp({ requests: [] })
    renderApp('/admin/zahtevi')
    const socket = await connected()
    await screen.findByRole('heading', { name: 'Nijedan zahtev ne čeka odluku' })
    act(() => socket.drop())
    world.requests = [request(5)]
    act(() => socket.open())
    await screen.findByText('Podnosilac5 Kos')
    expect(toasts()).toHaveLength(0)
  })

  it('while the list is 501, a live request is shown without actions', async () => {
    memberApp({ user: admin })
    server.use(http.get(`${API}/admin/*`, () => apiError(501, 'NOT_IMPLEMENTED')))
    renderApp('/admin/zahtevi')
    await screen.findByText('Funkcija još nije dostupna')
    const socket = await connected()
    act(() => socket.receive('role_request:created', request(1)))
    const section = await screen.findByRole('region', { name: 'Stigli uživo' })
    expect(within(section).getByText('Podnosilac1 Kos')).toBeTruthy()
    expect(within(section).queryByRole('button')).toBeNull()
    expect((await menu()).textContent).toContain('1 novi')
  })
})

describe('PDF report', () => {
  let saved: { name: string; url: string }[]
  beforeEach(() => {
    saved = []
    URL.createObjectURL = vi.fn(() => 'blob:izvestaj')
    URL.revokeObjectURL = vi.fn()
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      saved.push({ name: this.download, url: this.href })
    })
  })

  it('asks, waits until it is done, stops asking, and saves the PDF', async () => {
    const world = adminApp()
    renderApp('/admin/izvestaji')
    await user.click(await button('Napravi izveštaj'))
    await screen.findByRole('heading', { name: 'Izveštaj se pravi' })
    expect(screen.queryByRole('button', { name: 'Preuzmi PDF' })).toBeNull()
    world.report = 'done'
    const download = await button('Preuzmi PDF')
    const { polls } = world
    await pause(1_800)
    expect(world.polls).toBe(polls)

    await user.click(download)
    await waitFor(() => expect(saved).toHaveLength(1))
    expect(saved[0]).toEqual({ name: expect.stringMatching(/^traily-izvestaj-\d{4}-\d\d-\d\d\.pdf$/), url: 'blob:izvestaj' })
    // The token is in the header, not in the address.
    expect(world.sent).toEqual([['report', undefined], ['download ', true]])
  })

  it('keeps its state on the way to another page and back, and stops asking meanwhile', async () => {
    const world = adminApp()
    const { router } = renderApp('/admin/izvestaji')
    await user.click(await button('Napravi izveštaj'))
    await screen.findByRole('heading', { name: 'Izveštaj se pravi' })
    await act(() => router.navigate('/admin/korisnici'))
    await screen.findByRole('heading', { level: 1, name: 'Korisnici' })
    const { polls } = world
    await pause(1_800)
    expect(world.polls).toBe(polls)
    world.report = 'done'
    await act(() => router.navigate('/admin/izvestaji'))
    await button('Preuzmi PDF')
    expect(world.sent).toEqual([['report', undefined]])
  })

  it('a failed report can be asked for again', async () => {
    const world = adminApp()
    world.report = 'failed'
    renderApp('/admin/izvestaji')
    await user.click(await button('Napravi izveštaj'))
    await screen.findByRole('heading', { name: 'Izveštaj nije napravljen' })
    await user.click(await button('Pokušaj ponovo'))
    await waitFor(() => expect(world.sent).toHaveLength(2))
  })

  it('a response that is not a PDF is never saved', async () => {
    const world = adminApp()
    world.report = 'done'
    world.file = '<html>oops</html>'
    renderApp('/admin/izvestaji')
    await user.click(await button('Napravi izveštaj'))
    await user.click(await button('Preuzmi PDF'))
    await screen.findByText('Izveštaj nije preuzet. Server nije poslao ispravan PDF.')
    expect(saved).toHaveLength(0)
    expect(URL.createObjectURL).not.toHaveBeenCalled()
  })

  it('an expired report (404) leads to a new one', async () => {
    adminApp()
    server.use(http.get(`${API}/admin/reports/r-7`, () => apiError(404, 'NOT_FOUND')))
    renderApp('/admin/izvestaji')
    await user.click(await button('Napravi izveštaj'))
    await screen.findByRole('heading', { name: 'Izveštaj više nije na serveru' })
    await button('Napravi novi izveštaj')
  })

  it('501: says that it is not available and offers no file', async () => {
    adminApp()
    server.use(http.post(`${API}/admin/reports`, () => apiError(501, 'NOT_IMPLEMENTED')))
    renderApp('/admin/izvestaji')
    await user.click(await button('Napravi izveštaj'))
    await screen.findByText('Funkcija još nije dostupna')
    expect(screen.queryByRole('button', { name: /PDF/ })).toBeNull()
  })
})
