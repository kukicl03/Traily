import type { Difficulty, TrailSort, TrailType } from '../types/api'

/** Exactly the GET /trails query parameters from docs/API.md section 6 (no invented ones). */
export interface Filters {
  search: string
  mountain_range_id: string
  difficulty: '' | Difficulty
  trail_type: '' | TrailType
  sort: TrailSort
}

export const emptyFilters: Filters = { search: '', mountain_range_id: '', difficulty: '', trail_type: '', sort: 'rating' }
