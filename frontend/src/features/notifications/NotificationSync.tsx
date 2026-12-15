// Turns live events into cache changes and toasts. Mounted once, beside the pages; renders nothing.
import { useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '../../api/queryKeys'
import { paths } from '../../app/paths'
import { dismissRealtimeToasts, showRealtimeToast } from '../../app/toast'
import { can } from '../../auth/permissions'
import { sessionGuard } from '../../auth/sessionGuard'
import { useAuth } from '../../auth/useAuth'
import { useSocketEvent } from '../../realtime/useRealtime'
import type { Notification, RoleRequest, User } from '../../types/api'
import { removePending } from '../admin/cache'
import { receiveNotification, receiveRoleRequest } from './cache'
import { useMarkRead } from './mutations'
import { liveQuery } from './queries'
import { notificationLine, trailName, typeLabel } from './text'

function Sync({ user }: { user: User }) {
  const queryClient = useQueryClient()
  const { mutate: markRead } = useMarkRead(user.id)
  // Keeps the session's news in the cache even while no page shows them.
  useQuery(liveQuery(user.id))
  useEffect(() => dismissRealtimeToasts, [])

  const refresh = (...queryKeysToRefresh: (readonly unknown[])[]) => {
    for (const queryKey of queryKeysToRefresh) void queryClient.invalidateQueries({ queryKey })
  }

  /** Only what the event says has changed. */
  const refreshAffected = (n: Notification) => {
    if (n.type === 'new_transit' && n.trail_id !== null) refresh(queryKeys.trails.allTransits(n.trail_id))
    if (n.type === 'storm_warning' && n.trail_id !== null) refresh(queryKeys.trails.weather(n.trail_id))
    if (n.type === 'role_decision') {
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.all, exact: true })
      refresh(queryKeys.me.roleRequests())
    }
  }

  const announce = async (n: Notification) => {
    const sameSession = sessionGuard()
    const name = await trailName(queryClient, n.trail_id)
    if (!sameSession()) return
    const onOpen = () => {
      // Opening it is reading it; seeing the toast is not.
      if (queryClient.getQueryData(queryKeys.notifications.recent(user.id))) markRead(n)
    }
    void showRealtimeToast({
      id: `obavestenje-${n.id}`,
      kind: n.type === 'storm_warning' ? n.data.storm_kind : n.type,
      title: typeLabel(n),
      subject: name ?? (n.type === 'role_decision' ? undefined : 'Staza koju pratite'),
      description: notificationLine(n),
      link:
        n.type === 'role_decision'
          ? { to: paths.becomeAuthor, label: 'Pogledaj odluku', onOpen }
          : n.trail_id !== null
            ? { to: paths.trail(n.trail_id), label: 'Otvori stazu', onOpen }
            : undefined,
    })
  }

  useSocketEvent('notification', (n) => {
    if (!receiveNotification(queryClient, user.id, n)) return
    refreshAffected(n)
    void announce(n)
  })

  // The Engine sends these only to administrators; the check here keeps the interface consistent.
  const onRoleRequest = (request: RoleRequest) => {
    if (!can.accessAdmin(user)) return
    const isNew = receiveRoleRequest(queryClient, user.id, request)
    if (request.status !== 'pending') {
      removePending(queryClient, request.id)
      refresh(queryKeys.admin.allUsers())
    }
    refresh(queryKeys.admin.allRoleRequests(), queryKeys.admin.stats())
    if (!isNew) return
    void showRealtimeToast({
      id: `zahtev-${request.id}`,
      kind: 'role_request',
      title: 'Novi zahtev za ulogu autora',
      description: `${request.user.first_name} ${request.user.last_name}`,
      link: { to: paths.adminRoleRequests, label: 'Otvori zahteve' },
    })
  }
  useSocketEvent('role_request:created', onRoleRequest)
  useSocketEvent('role_request:updated', onRoleRequest)

  // Socket.IO does not repeat what was sent while the connection was down. Notifications are read
  // again from the Engine (once it has the route), without toasts; so is what they would refresh.
  useSocketEvent('recovered', () => {
    refresh(queryKeys.notifications.lists(user.id), queryKeys.me.roleRequests(), queryKeys.admin.allRoleRequests())
    void queryClient.invalidateQueries({ queryKey: queryKeys.me.all, exact: true })
    void queryClient.invalidateQueries({
      predicate: ({ queryKey }) => queryKey[0] === 'trails' && queryKey[2] === 'transits',
    })
  })

  return null
}

export function NotificationSync() {
  const { user } = useAuth()
  return user && <Sync key={user.id} user={user} />
}
