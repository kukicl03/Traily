import { infiniteQueryOptions, queryOptions, skipToken } from '@tanstack/react-query'
import { queryKeys } from '../../api/queryKeys'
import { parseNotification } from '../../realtime/payloads'
import type { Notification, NotificationsPage, RoleRequest } from '../../types/api'
import { notificationsApi } from './api'
import type { NotificationParams } from './api'

const RECENT = 10
const PER_PAGE = 20

async function load(params: NotificationParams, signal: AbortSignal): Promise<NotificationsPage> {
  const page = await notificationsApi.list(params, signal)
  // A row this version cannot show is left out instead of breaking the list.
  return { ...page, items: page.items.filter((item) => parseNotification(item) !== null) }
}

/** The newest notifications and the unread count, for the bell. The user is in every key. */
export const recentQuery = (userId: number) =>
  queryOptions({
    queryKey: queryKeys.notifications.recent(userId),
    queryFn: ({ signal }) => load({ page: 1, per_page: RECENT }, signal),
    staleTime: 60_000,
  })

/** The whole history, page by page. */
export const historyQuery = (userId: number, unread: boolean) =>
  infiniteQueryOptions({
    queryKey: queryKeys.notifications.history(userId, unread),
    queryFn: ({ pageParam, signal }) => load({ page: pageParam, per_page: PER_PAGE, unread: unread || undefined }, signal),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page * last.per_page < last.total ? last.page + 1 : undefined),
  })

/** What arrived over the socket since this page was opened. Memory only: not a history. */
export interface LiveNews {
  notifications: Notification[]
  /** For administrators: requests that arrived and have not been decided since. */
  roleRequests: RoleRequest[]
  /** Arrived after the user last opened the list. Not the read state, which only the Engine keeps. */
  unseenNotifications: number
  unseenRequests: number
}

export const noNews: LiveNews = { notifications: [], roleRequests: [], unseenNotifications: 0, unseenRequests: 0 }

/** Lives in the query cache, so logout and an account switch clear it with everything else. */
export const liveQuery = (userId: number) =>
  queryOptions<LiveNews>({
    queryKey: queryKeys.notifications.live(userId),
    queryFn: skipToken,
    initialData: noNews,
    staleTime: Infinity,
    gcTime: Infinity,
  })
