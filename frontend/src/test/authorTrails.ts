// The author's side of the Engine for tests: POST/PUT/DELETE /trails and POST /uploads/images in
// the shapes of docs/API.md §4 and §6, on top of the trail page and list handlers. Never imported
// by the application. The real upload route still answers 501, which is the default here too.
import { http, HttpResponse } from 'msw'
import type { TrailDetail, TrailInput, User } from '../types/api'
import { makeUser } from './renderApp'
import { API } from './server'
import { apiError, makeTrailDetail, weather } from './trailDetail'
import { ranges } from './trails'

export const author: User = makeUser({ id: 5, first_name: 'Marko', last_name: 'Ilić', role: 'author' })

const fromInput = (id: number, input: TrailInput): TrailDetail => {
  const { mountain_range_id, ...rest } = input
  return makeTrailDetail({
    ...rest,
    tags: { ...makeTrailDetail().tags, ...rest.tags },
    id,
    mountain_range: ranges.find((r) => r.id === mountain_range_id)!,
    average_rating: null,
    rating_count: 0,
    can_edit: true,
  })
}

export function authorHandlers(initial: TrailDetail[] = [], me: User = author) {
  const trails = new Map(initial.map((t) => [t.id, t]))
  const requests: string[] = []
  const bodies: TrailInput[] = []
  const emptyPage = { items: [], page: 1, per_page: 20, total: 0 }
  const log = (request: Request) => {
    const url = new URL(request.url)
    requests.push(`${request.method} ${url.pathname.replace('/api', '')}${url.search}`)
  }
  const one = (id: unknown) => trails.get(Number(id))

  const handlers = [
    http.get(`${API}/auth/me`, () => HttpResponse.json(me)),
    http.get(`${API}/mountain-ranges`, () => HttpResponse.json(ranges)),
    http.get(`${API}/trails/popular`, () => HttpResponse.json({ items: [] })),
    http.get(`${API}/trails`, ({ request }) => {
      log(request)
      const q = new URL(request.url).searchParams
      const page = Number(q.get('page') ?? 1)
      const per_page = Number(q.get('per_page') ?? 20)
      const found = [...trails.values()].filter(
        (t) =>
          (!q.get('author_id') || t.author.id === Number(q.get('author_id'))) &&
          t.name.toLowerCase().includes((q.get('search') ?? '').toLowerCase()),
      )
      return HttpResponse.json({ items: found.slice((page - 1) * per_page, page * per_page), page, per_page, total: found.length })
    }),
    http.get(`${API}/trails/:id`, ({ request, params }) => {
      log(request)
      const trail = one(params.id)
      return trail ? HttpResponse.json(trail) : apiError(404, 'NOT_FOUND')
    }),
    http.get(`${API}/trails/:id/weather`, () => HttpResponse.json(weather.live)),
    http.get(`${API}/trails/:id/transits`, () => HttpResponse.json({ ...emptyPage, record: null })),
    http.get(`${API}/trails/:id/comments`, () => HttpResponse.json(emptyPage)),
    http.post(`${API}/trails`, async ({ request }) => {
      log(request)
      const input = (await request.json()) as TrailInput
      bodies.push(input)
      const created = fromInput(100 + trails.size, input)
      trails.set(created.id, created)
      return HttpResponse.json(created, { status: 201 })
    }),
    http.put(`${API}/trails/:id`, async ({ request, params }) => {
      log(request)
      const input = (await request.json()) as TrailInput
      bodies.push(input)
      const saved = fromInput(Number(params.id), input)
      trails.set(saved.id, saved)
      return HttpResponse.json(saved)
    }),
    http.delete(`${API}/trails/:id`, ({ request, params }) => {
      log(request)
      trails.delete(Number(params.id))
      return new HttpResponse(null, { status: 204 })
    }),
    http.post(`${API}/uploads/images`, ({ request }) => {
      log(request)
      return apiError(501, 'NOT_IMPLEMENTED')
    }),
  ]
  return { handlers, requests, bodies, trails, count: (start: string) => requests.filter((r) => r.startsWith(start)).length }
}
