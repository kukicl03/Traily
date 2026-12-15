// Where live events meet the lists from the Engine. The Engine's `id` is the identity of a
// notification in both, so whatever arrives twice, or first one way and then the other, is one row.
import type { InfiniteData, QueryClient } from '@tanstack/react-query'
import { queryKeys } from '../../api/queryKeys'
import type { Notification, NotificationsPage, RoleRequest } from '../../types/api'
import { liveQuery, noNews } from './queries'
import type { LiveNews } from './queries'

type History = InfiniteData<NotificationsPage, number>
const keys = queryKeys.notifications

function patchLive(queryClient: QueryClient, userId: number, patch: (news: LiveNews) => LiveNews) {
  queryClient.setQueryData(liveQuery(userId).queryKey, (news: LiveNews | undefined) => patch(news ?? noNews))
}
const readLive = (queryClient: QueryClient, userId: number) =>
  queryClient.getQueryData<LiveNews>(keys.live(userId)) ?? noNews

/** Puts a live notification into every list. False: it has been announced already. */
export function receiveNotification(queryClient: QueryClient, userId: number, n: Notification): boolean {
  if (readLive(queryClient, userId).notifications.some((known) => known.id === n.id)) return false
  patchLive(queryClient, userId, (news) => ({
    ...news,
    notifications: [n, ...news.notifications],
    unseenNotifications: news.unseenNotifications + 1,
  }))

  const lists = { queryKey: keys.lists(userId) }
  // An answer on its way may have been written before this one existed: ask again afterwards.
  const outdated = queryClient.isFetching(lists) > 0
  const unread = n.is_read ? 0 : 1
  queryClient.setQueryData<NotificationsPage>(keys.recent(userId), (page) =>
    page && !page.items.some((item) => item.id === n.id)
      ? { ...page, items: [n, ...page.items], total: page.total + 1, unread_count: page.unread_count + unread }
      : page,
  )
  for (const onlyUnread of [false, true])
    queryClient.setQueryData<History>(keys.history(userId, onlyUnread), (data) => {
      if (!data || (onlyUnread && n.is_read)) return data
      if (data.pages.some((page) => page.items.some((item) => item.id === n.id))) return data
      const [first, ...rest] = data.pages
      return { ...data, pages: [{ ...first, items: [n, ...first.items] }, ...rest] }
    })
  if (outdated) void queryClient.invalidateQueries(lists)
  return true
}

/** A request another administrator has decided leaves the list; a new one enters it once. */
export function receiveRoleRequest(queryClient: QueryClient, userId: number, request: RoleRequest): boolean {
  const known = readLive(queryClient, userId).roleRequests.some((r) => r.id === request.id)
  if (request.status !== 'pending') {
    patchLive(queryClient, userId, (news) => ({
      ...news,
      roleRequests: news.roleRequests.filter((r) => r.id !== request.id),
      unseenRequests: Math.min(news.unseenRequests, news.roleRequests.length - (known ? 1 : 0)),
    }))
    return false
  }
  if (known) return false
  patchLive(queryClient, userId, (news) => ({
    ...news,
    roleRequests: [request, ...news.roleRequests],
    unseenRequests: news.unseenRequests + 1,
  }))
  return true
}

/** The user has opened the list. Says nothing about what has been read. */
export function markSeen(queryClient: QueryClient, userId: number) {
  const { unseenNotifications, unseenRequests } = readLive(queryClient, userId)
  if (unseenNotifications + unseenRequests === 0) return
  patchLive(queryClient, userId, (news) => ({ ...news, unseenNotifications: 0, unseenRequests: 0 }))
}

/** Ids of the unread notifications in the cache. */
export function unreadIds(queryClient: QueryClient, userId: number): Set<number> {
  const recent = queryClient.getQueryData<NotificationsPage>(keys.recent(userId))?.items ?? []
  const history = queryClient.getQueriesData<History>({ queryKey: keys.histories(userId) })
  const all = [...recent, ...history.flatMap(([, data]) => data?.pages.flatMap((p) => p.items) ?? [])]
  return new Set(all.filter((n) => !n.is_read).map((n) => n.id))
}

/** Shows the given notifications as read (or takes that back) in every list. */
export function setRead(queryClient: QueryClient, userId: number, ids: ReadonlySet<number>, read: boolean, unreadCount: (now: number) => number) {
  const change = (items: Notification[]) => items.map((n) => (ids.has(n.id) && n.is_read !== read ? { ...n, is_read: read } : n))
  const changePage = (page: NotificationsPage): NotificationsPage => ({ ...page, items: change(page.items) })
  queryClient.setQueryData<NotificationsPage>(
    keys.recent(userId),
    (page) => page && { ...changePage(page), unread_count: Math.max(0, unreadCount(page.unread_count)) },
  )
  queryClient.setQueriesData<History>({ queryKey: keys.histories(userId) }, (data) => data && { ...data, pages: data.pages.map(changePage) })
  patchLive(queryClient, userId, (news) => ({ ...news, notifications: change(news.notifications) }))
}
