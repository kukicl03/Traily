// TanStack Query options and hooks for trails (keys: api/queryKeys.ts). Every queryFn passes the
// abort signal, so a superseded search is cancelled.
import { useMemo } from 'react'
import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query'
import { isNotImplemented } from '../../api/errors'
import { queryKeys } from '../../api/queryKeys'
import type { TrailListItem, TrailListParams } from '../../types/api'
import { trailsApi } from './api'
import { hasRanges, matchesRanges, toApiParams } from './filters'
import type { TrailFilters } from './filters'

export const PER_PAGE = 12
/** The Engine's maximum page size (backend utils/pagination.py, API.md §1). */
const MAX_PER_PAGE = 100
/** Above this many matches the range filters ask for a narrower search instead of loading all. */
export const MAX_COMPLETE_SET = 500

/** Seeded on the server and never edited from the app. */
export const mountainRangesQuery = queryOptions({
  queryKey: queryKeys.mountainRanges,
  queryFn: ({ signal }) => trailsApi.mountainRanges(signal),
  staleTime: Infinity,
})

export const trailListQuery = (params: TrailListParams) =>
  queryOptions({
    queryKey: queryKeys.trails.list(params),
    queryFn: ({ signal }) => trailsApi.list(params, signal),
  })

interface CompleteSet {
  /** null when `total` is over MAX_COMPLETE_SET. */
  items: TrailListItem[] | null
  total: number
}

/** Every trail matching the server-side filters, in server order. */
export const completeTrailsQuery = (params: TrailListParams) =>
  queryOptions({
    queryKey: queryKeys.trails.complete(params),
    queryFn: async ({ signal }): Promise<CompleteSet> => {
      const load = (page: number) => trailsApi.list({ ...params, page, per_page: MAX_PER_PAGE }, signal)
      const first = await load(1)
      if (first.total > MAX_COMPLETE_SET) return { items: null, total: first.total }
      const pages = Math.ceil(first.total / MAX_PER_PAGE)
      const rest = await Promise.all(Array.from({ length: Math.max(0, pages - 1) }, (_, i) => load(i + 2)))
      // A trail published between two requests can shift one row onto the next page.
      const byId = new Map([first, ...rest].flatMap((p) => p.items).map((t) => [t.id, t]))
      return { items: [...byId.values()], total: byId.size }
    },
  })

/**
 * `/trails/popular` (Redis cache) still answers 501. Until it works, the same section shows the
 * best rated trails from GET /trails and says so: `source` picks the heading.
 */
export const popularTrailsQuery = (limit: number) =>
  queryOptions({
    queryKey: queryKeys.trails.popular(limit),
    queryFn: async ({ signal }): Promise<{ source: 'popular' | 'rated'; items: TrailListItem[] }> => {
      try {
        return { source: 'popular', items: await trailsApi.popular(limit, signal) }
      } catch (error) {
        if (!isNotImplemented(error)) throw error
      }
      const rated = await trailsApi.list({ sort: 'rating', per_page: limit }, signal)
      // The server puts unrated trails last; they do not belong under "best rated".
      return { source: 'rated', items: rated.items.filter((t) => t.average_rating !== null) }
    },
    staleTime: 60_000,
  })

export const trailDetailQuery = (id: number) =>
  queryOptions({
    queryKey: queryKeys.trails.detail(id),
    queryFn: ({ signal }) => trailsApi.detail(id, signal),
  })

/** The record and the number of logged transits (one row is enough for both). */
export const trailRecordQuery = (id: number) =>
  queryOptions({
    queryKey: queryKeys.trails.transits(id, { per_page: 1 }),
    queryFn: ({ signal }) => trailsApi.transits(id, { per_page: 1 }, signal),
  })

export const TRANSITS_PER_PAGE = 6
export const COMMENTS_PER_PAGE = 5

/** One page of crossings; every page also carries the trail's record. */
export const trailTransitsQuery = (id: number, page: number) =>
  queryOptions({
    queryKey: queryKeys.trails.transits(id, { page, per_page: TRANSITS_PER_PAGE }),
    queryFn: ({ signal }) => trailsApi.transits(id, { page, per_page: TRANSITS_PER_PAGE }, signal),
  })

export const trailCommentsQuery = (id: number, page: number) =>
  queryOptions({
    queryKey: queryKeys.trails.comments(id, { page, per_page: COMMENTS_PER_PAGE }),
    queryFn: ({ signal }) => trailsApi.comments(id, { page, per_page: COMMENTS_PER_PAGE }, signal),
  })

/**
 * The Engine owns caching, the backup copy and the circuit breaker (API.md §2, Weather), so the
 * client asks once and never retries or polls on its own. A live answer is good for 5 minutes; a
 * stale or unavailable one for 60 s (the breaker's default pause), so that opening the page again
 * later shows a recovered forecast.
 */
export const trailWeatherQuery = (id: number) =>
  queryOptions({
    queryKey: queryKeys.trails.weather(id),
    queryFn: ({ signal }) => trailsApi.weather(id, signal),
    staleTime: (query) => (query.state.data?.status === 'live' ? 5 * 60_000 : 60_000),
    retry: false,
    refetchOnWindowFocus: false,
  })

export interface TrailSearch {
  /** Undefined while loading, on error, and when `tooMany` is set. */
  result?: { items: TrailListItem[]; total: number; page: number; perPage: number }
  /** Matches before the range filters, when there are too many to load completely. */
  tooMany?: number
  isPending: boolean
  /** The previous result is still shown while the new one loads. */
  isUpdating: boolean
  error: unknown
  refetch: () => void
}

/** One search for both modes: the server pages, or the client pages a complete set. */
export function useTrailSearch(filters: TrailFilters, page: number, perPage = PER_PAGE): TrailSearch {
  const ranged = hasRanges(filters)
  const params = toApiParams(filters)

  const paged = useQuery({
    ...trailListQuery({ ...params, page, per_page: perPage }),
    enabled: !ranged,
    placeholderData: keepPreviousData,
  })
  const complete = useQuery({
    ...completeTrailsQuery(params),
    enabled: ranged,
    placeholderData: keepPreviousData,
  })

  const result = useMemo((): TrailSearch['result'] => {
    if (!ranged) return paged.data && { items: paged.data.items, total: paged.data.total, page, perPage }
    if (!complete.data?.items) return undefined
    const matching = complete.data.items.filter((t) => matchesRanges(t, filters))
    return { items: matching.slice((page - 1) * perPage, page * perPage), total: matching.length, page, perPage }
  }, [ranged, paged.data, complete.data, filters, page, perPage])

  const active = ranged ? complete : paged
  // A failed refresh in the background leaves the loaded list on the screen.
  const failed = active.isError && active.data === undefined
  return {
    result: failed ? undefined : result,
    tooMany: ranged && complete.data?.items === null ? complete.data.total : undefined,
    isPending: active.isPending,
    isUpdating: active.isPlaceholderData,
    error: failed ? active.error : null,
    refetch: () => void active.refetch(),
  }
}
