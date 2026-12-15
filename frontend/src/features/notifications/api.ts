// Notifications over REST (docs/API.md §7). All three routes still answer 501 on the Engine.
import { api } from '../../api/client'
import { env } from '../../config/env'
import type { NotificationsPage, PageParams } from '../../types/api'

export interface NotificationParams extends PageParams {
  unread?: boolean
}

const engine = {
  list: (params: NotificationParams, signal?: AbortSignal) =>
    api.get<NotificationsPage>('/notifications', { ...params }, signal),
  markRead: (id: number) => api.post<void>(`/notifications/${id}/read`),
  markAllRead: () => api.post<void>('/notifications/read-all'),
}

export type NotificationsApi = typeof engine

/** The Engine, or its stand-in under `npm run dev:simulation` (removed from builds). */
async function source(): Promise<NotificationsApi> {
  if (import.meta.env.DEV && env.simulateRealtime) return (await import('../../dev/simulation')).simulatedApi
  return engine
}

export const notificationsApi: NotificationsApi = {
  list: async (params, signal) => (await source()).list(params, signal),
  markRead: async (id) => (await source()).markRead(id),
  markAllRead: async () => (await source()).markAllRead(),
}
