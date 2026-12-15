// GET /trails for tests: the Engine's own filters, order and paging over a small data set
// (docs/API.md §6, backend trail_repository.py), recording every query it receives.
import { http, HttpResponse } from 'msw'
import type { MountainRange, TrailListItem } from '../types/api'
import { API } from './server'

export const ranges: MountainRange[] = [
  { id: 2, name: 'Kopaonik' },
  { id: 8, name: 'Rtanj' },
  { id: 1, name: 'Stara planina' },
]

export function makeTrail(id: number, overrides: Partial<TrailListItem> = {}): TrailListItem {
  return {
    id,
    name: `Staza ${id}`,
    mountain_range: ranges[id % 3],
    author: { id: 5, first_name: 'Marko', last_name: 'Ilić', profile_image_url: null },
    trail_type: 'summit',
    difficulty: 'medium',
    length_km: id,
    total_ascent_m: id * 100,
    highest_point_m: 1500,
    estimated_duration_min: id * 30,
    image_url: null,
    average_rating: null,
    rating_count: 0,
    favorites_count: 0,
    ...overrides,
  }
}

export function trailsHandlers(data: TrailListItem[]) {
  const requests: URLSearchParams[] = []
  const handlers = [
    http.get(`${API}/mountain-ranges`, () => HttpResponse.json(ranges)),
    http.get(`${API}/trails`, ({ request }) => {
      const q = new URL(request.url).searchParams
      requests.push(q)
      const page = Number(q.get('page') ?? 1)
      const perPage = Number(q.get('per_page') ?? 20)
      const matching = data.filter(
        (t) =>
          t.name.toLowerCase().includes((q.get('search') ?? '').toLowerCase()) &&
          (!q.get('mountain_range_id') || t.mountain_range.id === Number(q.get('mountain_range_id'))) &&
          (!q.get('difficulty') || t.difficulty === q.get('difficulty')) &&
          (!q.get('trail_type') || t.trail_type === q.get('trail_type')),
      )
      if (q.get('sort') === 'rating') matching.sort((a, b) => (b.average_rating ?? -1) - (a.average_rating ?? -1))
      if (q.get('sort') === 'favorites') matching.sort((a, b) => b.favorites_count - a.favorites_count)
      return HttpResponse.json({
        items: matching.slice((page - 1) * perPage, page * perPage),
        page,
        per_page: perPage,
        total: matching.length,
      })
    }),
  ]
  return { handlers, requests, last: () => requests[requests.length - 1] }
}
