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
    /** The user's own lists are kept whole (api/pages.ts), so they have no page in the key. */
    favorites: () => ['me', 'favorites'] as const,
    followed: () => ['me', 'followed'] as const,
    transits: () => ['me', 'transits'] as const,
    roleRequests: () => ['me', 'role-requests'] as const,
  },
  mountainRanges: ['mountain-ranges'] as const,
  trails: {
    all: ['trails'] as const,
    lists: () => ['trails', 'list'] as const,
    list: (params: TrailListParams) => ['trails', 'list', params] as const,
    /** All pages of one filter set (range filters work only on a complete set). */
    complete: (params: TrailListParams) => ['trails', 'list', 'complete', params] as const,
    populars: () => ['trails', 'popular'] as const,
    popular: (limit: number) => ['trails', 'popular', limit] as const,
    detail: (id: number) => ['trails', 'detail', id] as const,
    /** Every page of one trail's crossings or comments. */
    allTransits: (id: number) => ['trails', id, 'transits'] as const,
    allComments: (id: number) => ['trails', id, 'comments'] as const,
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
    /** Everything GET /notifications answers for one user; `live` stays apart (nothing to refetch). */
    lists: (userId: number) => ['notifications', userId, 'list'] as const,
    recent: (userId: number) => ['notifications', userId, 'list', 'recent'] as const,
    histories: (userId: number) => ['notifications', userId, 'list', 'history'] as const,
    history: (userId: number, unread: boolean) => ['notifications', userId, 'list', 'history', { unread }] as const,
    live: (userId: number) => ['notifications', userId, 'live'] as const,
  },
  admin: {
    all: ['admin'] as const,
    stats: () => ['admin', 'stats'] as const,
    allUsers: () => ['admin', 'users'] as const,
    users: (params: AdminUserParams = {}) => ['admin', 'users', params] as const,
    allRoleRequests: () => ['admin', 'role-requests'] as const,
    pendingRequests: () => ['admin', 'role-requests', 'pending'] as const,
    roleRequests: (status: RoleRequestStatus, page: number) => ['admin', 'role-requests', status, page] as const,
    currentReport: () => ['admin', 'report', 'current'] as const,
    report: (reportId: string | number) => ['admin', 'report', 'status', reportId] as const,
  },
} as const
