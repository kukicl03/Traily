// Live events and the list of notifications through the whole application, as docs/API.md §7 and §8
// describe them. The Engine is played by MSW (REST) and by test/sockets.ts (Socket.IO).
import { StrictMode } from 'react'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClientProvider } from '@tanstack/react-query'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { RouterProvider, createMemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { queryKeys } from '../../api/queryKeys'
import { createQueryClient } from '../../app/queryClient'
import { routes } from '../../app/router'
import { tokenStorage } from '../../auth/tokenStorage'
import { makeRoleRequest, me, memberApp } from '../../test/member'
import { fakeJwt, makeUser, renderApp } from '../../test/renderApp'
import { API, server } from '../../test/server'
import { activeSockets, newTransit, roleDecision, sockets, stormWarning } from '../../test/sockets'
import { apiError } from '../../test/trailDetail'
import type { Notification } from '../../types/api'

afterEach(() => {
  tokenStorage.clear()
  vi.restoreAllMocks()
})

/** GET /notifications and the read routes, working, over a list the test can change. */
function notificationRoutes(initial: Notification[]) {
  const world = { items: initial, lists: 0, sent: [] as string[], failRead: false }
  server.use(
    http.get(`${API}/notifications`, ({ request }) => {
      const query = new URL(request.url).searchParams
      const page = Number(query.get('page') ?? 1)
      const perPage = Number(query.get('per_page') ?? 12)
      const all = world.items.filter((n) => query.get('unread') !== 'true' || !n.is_read)
      world.lists += 1
      return HttpResponse.json({
        items: all.slice((page - 1) * perPage, page * perPage),
        page,
        per_page: perPage,
        total: all.length,
        unread_count: world.items.filter((n) => !n.is_read).length,
      })
    }),
    http.post(`${API}/notifications/:id/read`, ({ params }) => {
      world.sent.push(`read ${params.id}`)
      if (world.failRead) return apiError(500, 'INTERNAL_ERROR')
      world.items = world.items.map((n) => (n.id === Number(params.id) ? { ...n, is_read: true } : n))
      return new HttpResponse(null, { status: 204 })
    }),
    http.post(`${API}/notifications/read-all`, () => {
      world.sent.push('read-all')
      world.items = world.items.map((n) => ({ ...n, is_read: true }))
      return new HttpResponse(null, { status: 204 })
    }),
  )
  return world
}

async function connected(count = 1) {
  await waitFor(() => expect(sockets).toHaveLength(count))
  const socket = sockets[count - 1]
  act(() => socket.open())
  return socket
}
const pause = (ms: number) => act(() => new Promise<void>((resolve) => setTimeout(resolve, ms)))
const bell = (name: string) => screen.findByRole('button', { name })
const toasts = () => document.querySelectorAll<HTMLElement>('[data-sonner-toast]')
const rows = () => within(screen.getByRole('group', { name: 'Lista obaveštenja' })).queryAllByRole('article')

describe('connection and session', () => {
  it('a guest gets no connection and no bell', async () => {
    renderApp('/prijava')
    await screen.findByRole('heading', { level: 1 })
    await pause(50)
    expect(sockets).toHaveLength(0)
    expect(screen.queryByRole('button', { name: /Obaveštenja/ })).toBeNull()
  })

  it('waits until the Engine has confirmed the stored token', async () => {
    memberApp()
    let confirm: (() => void) | undefined
    server.use(
      http.get(`${API}/auth/me`, async () => {
        await new Promise<void>((resolve) => (confirm = resolve))
        return HttpResponse.json(me)
      }),
    )
    renderApp('/obavestenja')
    await waitFor(() => expect(confirm).toBeDefined())
    await pause(50)
    expect(sockets).toHaveLength(0)
    confirm?.()
    await waitFor(() => expect(sockets).toHaveLength(1))
    expect(sockets[0].token).toBe(tokenStorage.get())
  })

  it('StrictMode: one active connection, one listener, one toast', async () => {
    memberApp()
    const router = createMemoryRouter(routes, { initialEntries: ['/obavestenja'] })
    render(
      <StrictMode>
        <QueryClientProvider client={createQueryClient()}>
          <RouterProvider router={router} />
        </QueryClientProvider>
      </StrictMode>,
    )
    await waitFor(() => expect(activeSockets()).toHaveLength(1))
    const [socket] = activeSockets()
    act(() => socket.open())
    expect(socket.listenerCount('notification')).toBe(1)
    act(() => socket.receive('notification', newTransit(1)))
    await waitFor(() => expect(toasts()).toHaveLength(1))
  })

  it('moving between pages keeps the same connection', async () => {
    memberApp()
    const { router } = renderApp('/obavestenja')
    await connected()
    await act(() => router.navigate('/pracene'))
    await act(() => router.navigate('/obavestenja'))
    expect(sockets).toHaveLength(1)
    expect(sockets[0].connects).toBe(1)
  })

  it('logout disconnects and clears the notifications', async () => {
    memberApp()
    server.use(http.post(`${API}/auth/logout`, () => new HttpResponse(null, { status: 204 })))
    const { queryClient } = renderApp('/obavestenja')
    const socket = await connected()
    act(() => socket.receive('notification', newTransit(1)))
    await waitFor(() => expect(rows()).toHaveLength(1))
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Nalog: Ana Petrović' }))
    await user.click(screen.getAllByRole('button', { name: /Odjav/ })[0])
    await waitFor(() => expect(tokenStorage.get()).toBeNull())
    await waitFor(() => expect(activeSockets()).toHaveLength(0))
    expect(socket.listenerCount('notification')).toBe(0)
    expect(queryClient.getQueriesData({ queryKey: queryKeys.notifications.all })).toEqual([])
    await waitFor(() => expect(toasts()).toHaveLength(0))
  })

  it('another account: a new connection, nothing from the old one, late events ignored', async () => {
    const app = memberApp()
    const { queryClient } = renderApp('/obavestenja')
    const first = await connected()
    act(() => first.receive('notification', newTransit(1)))
    await waitFor(() => expect(rows()).toHaveLength(1))

    app.world.user = makeUser({ id: 2, first_name: 'Petar', email: 'petar@primer.rs' })
    act(() => {
      queryClient.clear()
      tokenStorage.set(fakeJwt(3600, 2))
      // Between the change of the token and the closing of the old connection.
      first.receive('notification', newTransit(2))
    })
    await screen.findByRole('button', { name: /Nalog: Petar/ })
    await waitFor(() => expect(activeSockets()).toHaveLength(1))
    expect(activeSockets()[0].token).toBe(tokenStorage.get())
    expect(first.active).toBe(false)
    await screen.findByText('Nemate novih obaveštenja')
    expect(queryClient.getQueryData(queryKeys.notifications.live(1))).toBeUndefined()
  })

  it('"unauthorized" ends the session like an expired token, without a loop', async () => {
    memberApp()
    const { location } = renderApp('/obavestenja')
    await waitFor(() => expect(sockets).toHaveLength(1))
    act(() => sockets[0].refuse('unauthorized'))
    await waitFor(() => expect(location()).toMatch(/^\/prijava\?.*sesija=istekla/))
    expect(tokenStorage.get()).toBeNull()
    expect(activeSockets()).toHaveLength(0)
    expect(sockets).toHaveLength(1)
  })
})

describe('live events without a history on the Engine (501)', () => {
  it('a crossing: toast, bell and list, with the trail’s name and never the server’s text', async () => {
    memberApp()
    const { queryClient } = renderApp('/obavestenja')
    await screen.findByText(/Istorija obaveštenja još nije dostupna na serveru/)
    const socket = await connected()
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
    act(() => socket.receive('notification', newTransit(1)))
    await waitFor(() => expect(toasts()).toHaveLength(1))
    const toast = within(toasts()[0])
    expect(toast.getByText('Marko Jović ima novi prelazak ove staze.')).toBeTruthy()
    expect(toast.getByRole('link', { name: 'Otvori stazu' }).getAttribute('href')).toBe('/staze/1')
    expect(rows()).toHaveLength(1)
    expect(screen.queryByText(/Server (title|message)/)).toBeNull()
    // Nothing is called unread while nobody keeps the read state.
    expect(screen.queryByText(/Nepročitano/)).toBeNull()
    expect(screen.queryByRole('button', { name: /Označi/ })).toBeNull()
    expect(invalidate.mock.calls.map(([filter]) => filter?.queryKey)).toEqual([queryKeys.trails.allTransits(1)])
  })

  it('the same notification twice is one row and one toast', async () => {
    memberApp()
    renderApp('/obavestenja')
    const socket = await connected()
    act(() => {
      socket.receive('notification', newTransit(1))
      socket.receive('notification', newTransit(1))
    })
    act(() => socket.drop())
    act(() => socket.open())
    act(() => socket.receive('notification', newTransit(1)))
    await waitFor(() => expect(toasts()).toHaveLength(1))
    expect(rows()).toHaveLength(1)
  })

  it('a storm says its kind and figure in words and stands apart from a crossing', async () => {
    memberApp()
    renderApp('/obavestenja')
    const socket = await connected()
    act(() => socket.receive('notification', stormWarning(1)))
    const text = 'Jak vetar na vrhu, do 72 km/h. Očekuje se u roku od 24 sata od slanja.'
    await waitFor(() => expect(toasts()).toHaveLength(1))
    expect(within(toasts()[0]).getByText(text)).toBeTruthy()
    expect(within(rows()[0]).getByText('Upozorenje o nevremenu')).toBeTruthy()
    expect(within(rows()[0]).getByText(text)).toBeTruthy()
  })

  it('the bell counts what has not been looked at, and opening it empties the count', async () => {
    memberApp()
    renderApp('/pracene')
    const socket = await connected()
    act(() => {
      socket.receive('notification', newTransit(1))
      socket.receive('notification', stormWarning(2))
    })
    const user = userEvent.setup()
    await user.click(await bell('Obaveštenja, 2 nova'))
    const panel = screen.getByRole('region', { name: 'Obaveštenja' })
    expect(within(panel).getAllByRole('article')).toHaveLength(2)
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('region', { name: 'Obaveštenja' })).toBeNull()
    expect(document.activeElement).toBe(await bell('Obaveštenja'))
  })

  it('a broken or unknown payload changes nothing and breaks nothing', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    memberApp()
    renderApp('/obavestenja')
    const socket = await connected()
    act(() => {
      for (const payload of [undefined, null, 'x', {}, { ...newTransit(1), data: null }, stormWarning(2, { storm_kind: 'tornado' })])
        socket.receive('notification', payload)
    })
    act(() => socket.receive('notification', newTransit(3)))
    await waitFor(() => expect(toasts()).toHaveLength(1))
    expect(rows()).toHaveLength(1)
  })

  it('a decision about the author role reads the account again', async () => {
    const app = memberApp()
    renderApp('/obavestenja')
    const socket = await connected()
    app.world.user = { ...me, role: 'author' }
    act(() => socket.receive('notification', roleDecision(1)))
    expect((await screen.findAllByText('Vaš zahtev je odobren. Sada možete da objavljujete staze.')).length).toBeGreaterThan(0)
    expect((await screen.findAllByRole('link', { name: /Objavi stazu/ })).length).toBeGreaterThan(0)
  })
})

describe('the list kept by the Engine', () => {
  it('shows the history without toasts, and says what is unread', async () => {
    notificationRoutes([newTransit(3), stormWarning(2), newTransit(1, { is_read: true })])
    memberApp()
    renderApp('/obavestenja')
    await waitFor(() => expect(rows()).toHaveLength(3))
    await bell('Obaveštenja, 2 nepročitana')
    expect(screen.getAllByText('Nepročitano.')).toHaveLength(2)
    expect(toasts()).toHaveLength(0)
  })

  it('a live event joins the list by its id and is not doubled by the next answer', async () => {
    const world = notificationRoutes([newTransit(1, { is_read: true })])
    memberApp()
    const { queryClient } = renderApp('/obavestenja')
    await waitFor(() => expect(rows()).toHaveLength(1))
    const socket = await connected()
    world.items = [stormWarning(2), ...world.items]
    act(() => socket.receive('notification', stormWarning(2)))
    await waitFor(() => expect(rows()).toHaveLength(2))
    await bell('Obaveštenja, 1 nepročitano')
    await act(() => queryClient.invalidateQueries({ queryKey: queryKeys.notifications.lists(1) }))
    expect(rows()).toHaveLength(2)
    await bell('Obaveštenja, 1 nepročitano')
  })

  it('after a reconnection the missed ones appear in the list, without a toast', async () => {
    const world = notificationRoutes([])
    memberApp()
    renderApp('/obavestenja')
    await screen.findByText('Nemate novih obaveštenja')
    const socket = await connected()
    act(() => socket.drop())
    const before = world.lists
    world.items = [stormWarning(5)]
    act(() => socket.open())
    await waitFor(() => expect(rows()).toHaveLength(1))
    expect(world.lists).toBe(before + 2) // the bell and the page, once each
    expect(toasts()).toHaveLength(0)
  })

  it('marks one as read, then all of them', async () => {
    const world = notificationRoutes([newTransit(3), newTransit(2), newTransit(1)])
    memberApp()
    renderApp('/obavestenja')
    await waitFor(() => expect(rows()).toHaveLength(3))
    const user = userEvent.setup()
    await user.click(within(rows()[0]).getByRole('button', { name: 'Označi kao pročitano' }))
    await bell('Obaveštenja, 2 nepročitana')
    await user.click(screen.getByRole('button', { name: 'Označi sve kao pročitano' }))
    await waitFor(() => expect(screen.queryByText('Nepročitano.')).toBeNull())
    await bell('Obaveštenja')
    expect(world.sent).toEqual(['read 3', 'read-all'])
  })

  it('a refused change is taken back and explained', async () => {
    const world = notificationRoutes([newTransit(1)])
    world.failRead = true
    memberApp()
    renderApp('/obavestenja')
    await waitFor(() => expect(rows()).toHaveLength(1))
    await userEvent.click(within(rows()[0]).getByRole('button', { name: 'Označi kao pročitano' }))
    await screen.findByText(/Obaveštenja nisu označena/)
    await screen.findByText('Nepročitano.')
    await bell('Obaveštenja, 1 nepročitano')
  })

  it('a toast on its own reads nothing; following its link does', async () => {
    const world = notificationRoutes([])
    memberApp()
    const { location } = renderApp('/pracene')
    const socket = await connected()
    await waitFor(() => expect(world.lists).toBeGreaterThan(0))
    await pause(50)
    world.items = [newTransit(1)]
    act(() => socket.receive('notification', newTransit(1)))
    const open = await screen.findByRole('link', { name: 'Otvori stazu' })
    expect(world.sent).toEqual([])
    await userEvent.click(open)
    await waitFor(() => expect(world.sent).toEqual(['read 1']))
    await waitFor(() => expect(location()).toBe('/staze/1'))
  })

  it('older pages load on request; a repeated row stays one', async () => {
    const world = notificationRoutes(Array.from({ length: 25 }, (_, i) => newTransit(25 - i, { is_read: true })))
    memberApp()
    renderApp('/obavestenja')
    await waitFor(() => expect(rows()).toHaveLength(20))
    world.items = [newTransit(26, { is_read: true }), ...world.items] // moves row 6 onto page 2
    await userEvent.click(screen.getByRole('button', { name: 'Prikaži starija' }))
    await waitFor(() => expect(rows()).toHaveLength(25))
    expect(screen.queryByRole('button', { name: 'Prikaži starija' })).toBeNull()
  })

  it('a failure offers another try and leaves the rest of the page alone', async () => {
    memberApp()
    server.use(http.get(`${API}/notifications`, () => apiError(500, 'INTERNAL_ERROR')))
    renderApp('/obavestenja')
    await screen.findByText('Obaveštenja nisu učitana')
    notificationRoutes([newTransit(1)])
    await userEvent.click(screen.getByRole('button', { name: /ponovo/i }))
    await waitFor(() => expect(rows()).toHaveLength(1))
  })
})

describe('requests for the author role', () => {
  const request = makeRoleRequest('pending', {
    id: 4,
    user: { id: 8, first_name: 'Iva', last_name: 'Kos', email: 'iva@primer.rs', profile_image_url: null },
  })

  it('an administrator sees a new one live; a decided one leaves the list', async () => {
    memberApp({ user: makeUser({ role: 'admin' }) })
    const { queryClient } = renderApp('/obavestenja')
    const socket = await connected()
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
    act(() => {
      socket.receive('role_request:created', request)
      socket.receive('role_request:created', request)
    })
    const section = await screen.findByRole('region', { name: 'Zahtevi za ulogu autora' })
    expect(within(section).getAllByRole('article')).toHaveLength(1)
    await waitFor(() => expect(toasts()).toHaveLength(1))
    expect(invalidate.mock.calls.map(([filter]) => filter?.queryKey)).toContainEqual(queryKeys.admin.allRoleRequests())
    act(() => socket.receive('role_request:updated', { ...request, status: 'approved' }))
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Zahtevi za ulogu autora' })).toBeNull())
  })

  it.each(['hiker', 'author'] as const)('role %s: the event is ignored', async (role) => {
    memberApp({ user: makeUser({ role }) })
    const { queryClient } = renderApp('/obavestenja')
    const socket = await connected()
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
    act(() => socket.receive('role_request:created', request))
    await pause(30)
    expect(screen.queryByText('Iva Kos')).toBeNull()
    expect(toasts()).toHaveLength(0)
    expect(invalidate).not.toHaveBeenCalled()
  })
})

describe('interruptions', () => {
  it('a short one is not mentioned, a long one quietly', async () => {
    memberApp()
    renderApp('/obavestenja')
    const socket = await connected()
    const note = /trenutno ne stižu uživo/
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      act(() => socket.drop())
      await act(() => vi.advanceTimersByTimeAsync(5_000))
      expect(screen.queryByText(note)).toBeNull()
      await act(() => vi.advanceTimersByTimeAsync(6_000))
      expect(screen.getByText(note)).toBeTruthy()
      act(() => socket.open())
      expect(screen.queryByText(note)).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })
})
