// The user's two lists of trails (API.md §6, §7). In `api/` and not in a feature, because the trail
// cards read them too: `TrailListItem` does not say whether the trail is a favourite.
import { useCallback } from 'react'
import { queryOptions, useQuery } from '@tanstack/react-query'
import { useAuth } from '../auth/useAuth'
import type { Paginated, TrailListItem } from '../types/api'
import { api } from './client'
import { loadAll } from './pages'
import { queryKeys } from './queryKeys'

/** Newest additions first (the Engine's order). */
export const favoritesQuery = queryOptions({
  queryKey: queryKeys.me.favorites(),
  queryFn: ({ signal }) => loadAll((page) => api.get<Paginated<TrailListItem>>('/users/me/favorites', { ...page }, signal)),
  staleTime: 60_000,
})

export const followedQuery = queryOptions({
  queryKey: queryKeys.me.followed(),
  queryFn: ({ signal }) => loadAll((page) => api.get<Paginated<TrailListItem>>('/users/me/followed', { ...page }, signal)),
  staleTime: 60_000,
})

/** One request for all cards on the page; a card renders again only when its own answer changes. */
export function useIsFavorite(trailId: number): boolean {
  const { status } = useAuth()
  const { data = false } = useQuery({
    ...favoritesQuery,
    enabled: status === 'authenticated',
    select: useCallback((trails: TrailListItem[]) => trails.some((t) => t.id === trailId), [trailId]),
  })
  return data
}
