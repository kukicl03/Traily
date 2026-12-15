// Query key factory (IMPLEMENTATION_PLAN.md §5). One hierarchy for the whole app, so a mutation
// in one feature can invalidate another feature's data by prefix, e.g.
// `queryClient.invalidateQueries({ queryKey: queryKeys.trails.lists() })` after a new rating.
// Feature `queries.ts` modules pair these keys with fetchers via `queryOptions`.
//
// Relation to the backend Redis caches: the client cache only dedupes requests and keeps the
// previous screen while refetching. Short staleTimes (in each feature's queryOptions) keep the
// Engine's Redis caches and their invalidation the source of truth; the client never keeps a
// weather forecast longer than the backend TTL and builds no fallback of its own.
import type { AdminUserParams, PageParams, RoleRequestStatus, TrailListParams } from '../types/api'

export const queryKeys = {
  me: {
    all: ['me'] as const,
    favorites: (p: PageParams = {}) => ['me', 'favorites', p] as const,
    followed: (p: PageParams = {}) => ['me', 'followed', p] as const,
    transits: (p: PageParams = {}) => ['me', 'transits', p] as const,
    roleRequests: () => ['me', 'role-requests'] as const,
  },
  mountainRanges: ['mountain-ranges'] as const,
  trails: {
    all: ['trails'] as const,
    lists: () => ['trails', 'list'] as const,
    list: (params: TrailListParams) => ['trails', 'list', params] as const,
    /** All pages of one filter set (range filters work only on a complete set). */
    complete: (params: TrailListParams) => ['trails', 'list', 'complete', params] as const,
    popular: (limit: number) => ['trails', 'popular', limit] as const,
    detail: (id: number) => ['trails', 'detail', id] as const,
    transits: (id: number, p: PageParams = {}) => ['trails', id, 'transits', p] as const,
    comments: (id: number, p: PageParams = {}) => ['trails', id, 'comments', p] as const,
    weather: (id: number) => ['trails', id, 'weather'] as const,
  },
  authors: {
    all: ['authors'] as const,
    top: (limit: number) => ['authors', 'top', limit] as const,
    detail: (id: number) => ['authors', id] as const,
  },
  notifications: {
    all: ['notifications'] as const,
    list: (p: PageParams & { unread?: boolean } = {}) => ['notifications', p] as const,
  },
  admin: {
    all: ['admin'] as const,
    stats: () => ['admin', 'stats'] as const,
    users: (params: AdminUserParams = {}) => ['admin', 'users', params] as const,
    roleRequests: (status: RoleRequestStatus) => ['admin', 'role-requests', status] as const,
    report: (reportId: string | number) => ['admin', 'report', reportId] as const,
  },
} as const
