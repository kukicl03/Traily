// Read state (docs/API.md §7). Only the Engine keeps it: the change is shown at once, taken back when
// the Engine refuses, and the lists are read again afterwards.
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '../../api/queryKeys'
import { sessionGuard } from '../../auth/sessionGuard'
import type { Notification, NotificationsPage } from '../../types/api'
import { notificationsApi } from './api'
import { setRead, unreadIds } from './cache'

const mutationKey = ['notifications-read']

function useReadMutation<T>(
  userId: number,
  send: (input: T) => Promise<void>,
  pick: (input: T, unread: Set<number>) => Set<number>,
  countAfter: (now: number, picked: Set<number>) => number,
) {
  const queryClient = useQueryClient()
  const lists = { queryKey: queryKeys.notifications.lists(userId) }
  return useMutation({
    mutationKey,
    mutationFn: send,
    onMutate: async (input) => {
      const sameSession = sessionGuard()
      await queryClient.cancelQueries(lists)
      const ids = pick(input, unreadIds(queryClient, userId))
      const before = queryClient.getQueryData<NotificationsPage>(queryKeys.notifications.recent(userId))?.unread_count ?? 0
      const after = countAfter(before, ids)
      if (sameSession()) setRead(queryClient, userId, ids, true, () => after)
      return { sameSession, ids, difference: before - after }
    },
    onError: (_error, _input, undo) => {
      if (undo?.sameSession()) setRead(queryClient, userId, undo.ids, false, (now) => now + undo.difference)
    },
    onSettled: (_data, _error, _input, context) => {
      // Several rows in a row: read the lists once, after the last one.
      if (context?.sameSession() && queryClient.isMutating({ mutationKey }) <= 1) void queryClient.invalidateQueries(lists)
    },
  })
}

export const useMarkRead = (userId: number) =>
  useReadMutation<Notification>(
    userId,
    (n) => notificationsApi.markRead(n.id),
    (n, unread) => new Set(unread.has(n.id) ? [n.id] : []),
    (now, picked) => Math.max(0, now - picked.size),
  )

export const useMarkAllRead = (userId: number) =>
  useReadMutation<void>(
    userId,
    () => notificationsApi.markAllRead(),
    (_input, unread) => unread,
    () => 0,
  )
