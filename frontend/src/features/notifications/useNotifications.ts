import { useQuery } from '@tanstack/react-query'
import { can } from '../../auth/permissions'
import type { User } from '../../types/api'
import { liveQuery, noNews, recentQuery } from './queries'

/**
 * The newest notifications and the number on the bell. While the Engine has no history (501, or it
 * cannot be reached) these are the ones that arrived since the page was opened, and the number
 * counts those not looked at yet instead of unread ones.
 */
export function useNotifications(user: User) {
  const recent = useQuery(recentQuery(user.id))
  const { data: live = noNews } = useQuery(liveQuery(user.id))
  const stored = recent.data !== undefined
  const roleRequests = can.accessAdmin(user) ? live.roleRequests : []
  const unread = recent.data?.unread_count ?? live.unseenNotifications
  return {
    recent,
    stored,
    items: recent.data ? recent.data.items : live.notifications,
    /** Arrived live; their list on the Engine belongs to the administrator pages (phase 8). */
    roleRequests,
    unread,
    count: unread + (can.accessAdmin(user) ? live.unseenRequests : 0),
  }
}
