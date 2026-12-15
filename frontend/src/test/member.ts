// A signed-in user's side of the Engine for tests: lists, crossings, rating, comments, profile,
// author profile and role requests, in the shapes of docs/API.md §4, §6 and §7, on top of the trail
// page. Never imported by the application.
import { http, HttpResponse } from 'msw'
import { tokenStorage } from '../auth/tokenStorage'
import type {
  AuthorProfile,
  Comment,
  CommentInput,
  ProfileInput,
  RoleRequest,
  RoleRequestStatus,
  TrailListItem,
  Transit,
  TransitInput,
  User,
} from '../types/api'
import { fakeJwt, makeUser } from './renderApp'
import { API, server } from './server'
import { apiError, makeComment, makeTransit, trailPageHandlers } from './trailDetail'

export const me: User = makeUser()
const summary = ({ id, first_name, last_name, profile_image_url }: User) => ({ id, first_name, last_name, profile_image_url })

export function makeRoleRequest(status: RoleRequestStatus, overrides: Partial<RoleRequest> = {}): RoleRequest {
  return {
    id: 1,
    user: { ...summary(me), email: me.email },
    status,
    rejection_reason: null,
    created_at: '2026-12-01T09:00:00+00:00',
    decided_at: status === 'pending' ? null : '2026-12-03T09:00:00+00:00',
    ...overrides,
  }
}

export const ownTransit = (id: number, overrides: Partial<Transit> = {}) => makeTransit(id, { user: summary(me), ...overrides })
export const ownComment = (id: number, overrides: Partial<Comment> = {}) => makeComment(id, { user: summary(me), ...overrides })

interface MemberWorld {
  user: User
  favorites: TrailListItem[]
  followed: TrailListItem[]
  roleRequests: RoleRequest[]
  author: AuthorProfile | null
}

type Initial = Partial<MemberWorld> & Parameters<typeof trailPageHandlers>[0]

/** Signs the user in and installs every handler; `sent` collects bodies as ["METHOD /path", body]. */
export function memberApp(initial: Initial = {}) {
  const page = trailPageHandlers(initial)
  const trailWorld = page.world
  const world: MemberWorld = {
    user: me,
    favorites: [],
    followed: [],
    roleRequests: [],
    author: null,
    ...initial,
  }
  const sent: [string, unknown][] = []
  const record = async (request: Request) => {
    const text = await request.text()
    const body = text ? JSON.parse(text) : undefined
    sent.push([`${request.method} ${new URL(request.url).pathname.replace('/api', '')}`, body])
    return body
  }
  const list = <T,>(items: T[]) => HttpResponse.json({ items, page: 1, per_page: 100, total: items.length })
  const none = () => new HttpResponse(null, { status: 204 })

  const saveTransit = (id: number, body: TransitInput): Transit => ownTransit(id, { ...body, image_url: body.image_url ?? null })

  tokenStorage.set(fakeJwt(3600, world.user.id))
  server.use(
    http.get(`${API}/auth/me`, () => HttpResponse.json(world.user)),
    http.put(`${API}/users/me`, async ({ request }) => {
      world.user = { ...world.user, ...((await record(request)) as ProfileInput) }
      return HttpResponse.json(world.user)
    }),
    http.get(`${API}/users/me/favorites`, () => list(world.favorites)),
    http.get(`${API}/users/me/followed`, () => list(world.followed)),
    http.get(`${API}/users/me/transits`, () => list(trailWorld.transits.filter((t) => t.user.id === world.user.id))),

    http.post(`${API}/trails/1/transits`, async ({ request }) => {
      const created = saveTransit(500, await record(request))
      trailWorld.transits = [created, ...trailWorld.transits]
      return HttpResponse.json(created, { status: 201 })
    }),
    http.put(`${API}/transits/:id`, async ({ request, params }) => {
      const saved = saveTransit(Number(params.id), await record(request))
      trailWorld.transits = trailWorld.transits.map((t) => (t.id === saved.id ? saved : t))
      return HttpResponse.json(saved)
    }),
    http.delete(`${API}/transits/:id`, async ({ request, params }) => {
      await record(request)
      trailWorld.transits = trailWorld.transits.filter((t) => t.id !== Number(params.id))
      return none()
    }),

    http.put(`${API}/trails/1/rating`, async ({ request }) => {
      const { value } = await record(request)
      trailWorld.trail = { ...trailWorld.trail, my_rating: value, rating_count: 13, average_rating: 4.5 }
      return HttpResponse.json({ my_rating: value, rating_count: 13, average_rating: 4.5 })
    }),
    http.delete(`${API}/trails/1/rating`, async ({ request }) => {
      await record(request)
      trailWorld.trail = { ...trailWorld.trail, my_rating: null, rating_count: 12, average_rating: 4.8 }
      return HttpResponse.json({ my_rating: null, rating_count: 12, average_rating: 4.8 })
    }),
    http.post(`${API}/trails/1/comments`, async ({ request }) => {
      const body = (await record(request)) as CommentInput
      const created = ownComment(700, { ...body, image_url: body.image_url ?? null })
      trailWorld.comments = [created, ...trailWorld.comments]
      return HttpResponse.json(created, { status: 201 })
    }),
    http.delete(`${API}/comments/:id`, async ({ request, params }) => {
      await record(request)
      trailWorld.comments = trailWorld.comments.filter((c) => c.id !== Number(params.id))
      return none()
    }),

    http.get(`${API}/role-requests/me`, () => HttpResponse.json(world.roleRequests)),
    http.post(`${API}/role-requests`, async ({ request }) => {
      await record(request)
      if (world.roleRequests[0]?.status === 'pending') return apiError(409, 'CONFLICT')
      const created = makeRoleRequest('pending', { id: 10 + world.roleRequests.length })
      world.roleRequests = [created, ...world.roleRequests]
      return HttpResponse.json(created, { status: 201 })
    }),
    http.get(`${API}/authors/:id`, () => (world.author ? HttpResponse.json(world.author) : apiError(404, 'NOT_FOUND'))),
    ...page.handlers,
  )
  return { ...page, world, trailWorld, sent, sentTo: (line: string) => sent.filter(([l]) => l === line).map(([, body]) => body) }
}
