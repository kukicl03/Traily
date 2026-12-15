// Trail endpoints (docs/API.md §6, §7). Rating, comment and transit writes are added here with their forms.
import { api } from '../../api/client'
import type {
  Comment,
  MountainRange,
  PageParams,
  Paginated,
  TrailDetail,
  TrailInput,
  TrailListItem,
  TrailListParams,
  TrailTransitsPage,
  Weather,
} from '../../types/api'

export const trailsApi = {
  mountainRanges: (signal?: AbortSignal) => api.get<MountainRange[]>('/mountain-ranges', undefined, signal),
  list: (params: TrailListParams, signal?: AbortSignal) =>
    api.get<Paginated<TrailListItem>>('/trails', { ...params }, signal),
  popular: (limit: number, signal?: AbortSignal) => api.get<TrailListItem[]>('/trails/popular', { limit }, signal),
  detail: (id: number, signal?: AbortSignal) => api.get<TrailDetail>(`/trails/${id}`, undefined, signal),
  create: (input: TrailInput) => api.post<TrailDetail>('/trails', input),
  update: (id: number, input: TrailInput) => api.put<TrailDetail>(`/trails/${id}`, input),
  remove: (id: number) => api.delete(`/trails/${id}`),
  transits: (id: number, page: PageParams, signal?: AbortSignal) =>
    api.get<TrailTransitsPage>(`/trails/${id}/transits`, { ...page }, signal),
  comments: (id: number, page: PageParams, signal?: AbortSignal) =>
    api.get<Paginated<Comment>>(`/trails/${id}/comments`, { ...page }, signal),
  weather: (id: number, signal?: AbortSignal) => api.get<Weather>(`/trails/${id}/weather`, undefined, signal),
  setFavorite: (id: number, on: boolean) =>
    on ? api.put<void>(`/trails/${id}/favorite`) : api.delete(`/trails/${id}/favorite`),
  setFollowing: (id: number, on: boolean) =>
    on ? api.put<void>(`/trails/${id}/follow`) : api.delete(`/trails/${id}/follow`),
}
