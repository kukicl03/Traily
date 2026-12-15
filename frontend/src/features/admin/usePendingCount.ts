import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../../auth/useAuth'
import { formatInt, plural } from '../../lib/format'
import { liveQuery, noNews } from '../notifications/queries'
import { adminRoleRequestsQuery } from './queries'

/**
 * Requests that wait for a decision. While the Engine has no list (501), only those that arrived live
 * since the page was opened are known, and they are called new, not pending.
 */
export function usePendingCount() {
  const { user } = useAuth()
  const pending = useQuery(adminRoleRequestsQuery('pending'))
  const { data: live = noNews } = useQuery(liveQuery(user?.id ?? 0))
  const known = pending.data !== undefined
  const count = known ? pending.data.total : live.roleRequests.length
  return {
    count,
    label: known ? `${formatInt(count)} na čekanju` : `${formatInt(count)} ${plural(count, 'novi', 'nova', 'novih')}`,
    error: pending.error,
  }
}
