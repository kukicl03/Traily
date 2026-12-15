// One trail page for tests: GET /trails/{id} and its weather, crossings and comments, in the
// shapes of docs/API.md §2 and §6. Weather states change `world.weather`; request failures
// override a handler with `server.use`.
import { http, HttpResponse } from 'msw'
import type { Comment, TrailDetail, Transit, UserSummary, Weather } from '../types/api'
import { API } from './server'
import { makeTrail } from './trails'

export const hikers: UserSummary[] = [
  { id: 11, first_name: 'Jovana', last_name: 'Savić', profile_image_url: null },
  { id: 12, first_name: 'Petar', last_name: 'Nikolić', profile_image_url: null },
]

export function makeTrailDetail(overrides: Partial<TrailDetail> = {}): TrailDetail {
  return {
    ...makeTrail(1, {
      name: 'Uspon na Midžor',
      mountain_range: { id: 1, name: 'Stara planina' },
      length_km: 14.5,
      total_ascent_m: 820,
      highest_point_m: 2169,
      estimated_duration_min: 360,
      image_url: 'https://slike.test/midzor.jpg',
      average_rating: 4.8,
      rating_count: 12,
    }),
    peak_latitude: 43.395,
    peak_longitude: 22.678,
    recommended_season: 'summer',
    recommended_start_time: 'early_morning',
    group_size_min: 2,
    group_size_max: 12,
    equipment: 'Štapovi i jakna za vetar',
    steps: ['Babin zub', 'Greben', 'Midžor'],
    tags: { is_marked: true, has_water_source: false, has_mountain_hut: true, kid_friendly: false, pets_allowed: false },
    followers_count: 4,
    my_rating: null,
    is_favorite: false,
    is_following: false,
    can_edit: false,
    created_at: '2026-11-01T10:00:00+00:00',
    updated_at: '2026-11-02T10:00:00+00:00',
    ...overrides,
  }
}

export function makeTransit(id: number, overrides: Partial<Transit> = {}): Transit {
  return {
    id,
    trail_id: 1,
    trail_name: 'Uspon na Midžor',
    user: hikers[id % 2],
    date: '2026-09-19',
    duration_minutes: 400 + id,
    distance_km: 14.5,
    weather: 'sunny',
    image_url: null,
    created_at: '2026-09-19T18:00:00+00:00',
    ...overrides,
  }
}

export function makeComment(id: number, overrides: Partial<Comment> = {}): Comment {
  return {
    id,
    trail_id: 1,
    user: hikers[id % 2],
    title: `Komentar ${id}`,
    text: `Tekst ${id}`,
    image_url: null,
    created_at: '2026-10-01T09:00:00+00:00',
    ...overrides,
  }
}

const reading: Omit<Weather, 'status'> = {
  fetched_at: '2026-12-01T08:30:00+00:00',
  current: { temperature_c: -8.4, wind_kmh: 9, precipitation_mm: 0, visibility_m: 25400 },
  daily: [
    { date: '2026-12-02', temperature_min_c: -11, temperature_max_c: -2, precipitation_mm: 0, wind_max_kmh: 6, weather_code: 1 },
    { date: '2026-12-03', temperature_min_c: -3, temperature_max_c: 4, precipitation_mm: 1.5, wind_max_kmh: 20, weather_code: 3 },
    { date: '2026-12-04', temperature_min_c: -1, temperature_max_c: 2, precipitation_mm: 0, wind_max_kmh: 11, weather_code: 3 },
  ],
}

export const weather = {
  live: { status: 'live', ...reading } as Weather,
  stale: { status: 'stale', ...reading } as Weather,
  unavailable: { status: 'unavailable', fetched_at: null, current: null, daily: null } as Weather,
}

export const apiError = (status: number, code: string) =>
  HttpResponse.json({ error: { code, message: 'raw server text' } }, { status })

interface World {
  trail: TrailDetail
  weather: Weather
  transits: Transit[]
  comments: Comment[]
}

/** Handlers over one mutable `world`, plus every request as "METHOD /path". */
export function trailPageHandlers(initial: Partial<World> = {}) {
  const world: World = { trail: makeTrailDetail(), weather: weather.live, transits: [], comments: [], ...initial }
  const requests: string[] = []
  const log = (request: Request) => requests.push(`${request.method} ${new URL(request.url).pathname.replace('/api', '')}`)

  function paged<T>(request: Request, items: T[]) {
    const q = new URL(request.url).searchParams
    const page = Number(q.get('page') ?? 1)
    const per_page = Number(q.get('per_page') ?? 20)
    return { items: items.slice((page - 1) * per_page, page * per_page), page, per_page, total: items.length }
  }
  // Both lists answer 204 without a body.
  const toggle = (path: string, field: 'is_favorite' | 'is_following') =>
    (['put', 'delete'] as const).map((method) =>
      http[method](`${API}/trails/1/${path}`, ({ request }) => {
        log(request)
        world.trail = { ...world.trail, [field]: method === 'put' }
        return new HttpResponse(null, { status: 204 })
      }),
    )

  const handlers = [
    http.get(`${API}/trails/1`, ({ request }) => {
      log(request)
      return HttpResponse.json(world.trail)
    }),
    http.get(`${API}/trails/1/weather`, ({ request }) => {
      log(request)
      return HttpResponse.json(world.weather)
    }),
    http.get(`${API}/trails/1/transits`, ({ request }) => {
      log(request)
      const record = [...world.transits].sort((a, b) => a.duration_minutes - b.duration_minutes)[0] ?? null
      return HttpResponse.json({ ...paged(request, world.transits), record })
    }),
    http.get(`${API}/trails/1/comments`, ({ request }) => {
      log(request)
      return HttpResponse.json(paged(request, world.comments))
    }),
    ...toggle('favorite', 'is_favorite'),
    ...toggle('follow', 'is_following'),
  ]
  return { world, handlers, requests, count: (line: string) => requests.filter((r) => r === line).length }
}
