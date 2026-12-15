// MSW server for tests only (IMPLEMENTATION_PLAN.md §1: mock data lives in tests, never in app code).
// Tests register handlers per case with `server.use(...)`; unhandled requests fail the test.
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'

export const API = 'http://engine.test/api'

/**
 * Asked on every page once a user is signed in: the favourites (none by default), and the
 * notifications, which the Engine still answers with 501.
 */
export const server = setupServer(
  http.get(`${API}/users/me/favorites`, () => HttpResponse.json({ items: [], page: 1, per_page: 100, total: 0 })),
  http.get(`${API}/notifications`, () =>
    HttpResponse.json({ error: { code: 'NOT_IMPLEMENTED', message: 'Not implemented' } }, { status: 501 }),
  ),
)
