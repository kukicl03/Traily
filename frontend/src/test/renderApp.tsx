// Renders the real route table (guards, layout, pages) in a memory router with a fresh
// QueryClient. Pages that are not under test can be replaced with vi.mock in the test file.
import { render } from '@testing-library/react'
import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider, createMemoryRouter } from 'react-router'
import { createQueryClient } from '../app/queryClient'
import { routes } from '../app/router'
import type { User } from '../types/api'

/** An unsigned JWT-shaped token whose payload carries `exp` (all the client ever reads). */
export function fakeJwt(expiresInSeconds = 3600, id = 1): string {
  const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_')
  const exp = Math.floor(Date.now() / 1000) + expiresInSeconds
  return `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: String(id), exp, jti: `jti-${id}-${exp}-${Math.random()}` })}.sig`
}

export function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: 1,
    first_name: 'Ana',
    last_name: 'Petrović',
    email: 'ana@primer.rs',
    birth_date: '1995-03-02',
    gender: 'female',
    country: 'Srbija',
    street: 'Njegoševa',
    street_number: '5',
    role: 'hiker',
    profile_image_url: null,
    created_at: '2026-01-01T10:00:00Z',
    ...overrides,
  }
}

export function renderApp(path: string) {
  const queryClient = createQueryClient()
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  const view = render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  const location = () => `${router.state.location.pathname}${router.state.location.search}`
  return { ...view, router, queryClient, location }
}
