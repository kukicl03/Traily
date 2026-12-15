// Crossings (docs/API.md §7). Reading a trail's crossings: features/trails/api.ts.
import { api } from '../../api/client'
import type { PageParams, Paginated, Transit, TransitInput } from '../../types/api'

export const transitsApi = {
  mine: (page: PageParams, signal?: AbortSignal) => api.get<Paginated<Transit>>('/users/me/transits', { ...page }, signal),
  create: (trailId: number, input: TransitInput) => api.post<Transit>(`/trails/${trailId}/transits`, input),
  /** The trail of a crossing cannot change (no such field in the contract). */
  update: (id: number, input: TransitInput) => api.put<Transit>(`/transits/${id}`, input),
  remove: (id: number) => api.delete(`/transits/${id}`),
}
