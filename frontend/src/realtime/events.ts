// Socket.IO contract (docs/API.md §8), typed once so RealtimeProvider and
// `useSocketEvent` cannot drift from it. Server → client only; the client emits nothing
// (all actions go through REST).
//
// Sent by the Engine today: `notification` (new_transit) and `role_request:created`. The storm worker
// and the admin routes are stubs, so `storm_warning`, `role_decision` and `role_request:updated` are
// handled here but arrive only once the backend sends them.
import type { Notification, RoleRequest } from '../types/api'

export interface ServerToClientEvents {
  /** Room `user:<id>`: new transit on a followed trail, storm warning, role decision. */
  notification: (payload: Notification) => void
  /** Room `admins`: a hiker asked for the author role. */
  'role_request:created': (payload: RoleRequest) => void
  /** Room `admins`: another admin decided, so the request leaves everyone's pending list. */
  'role_request:updated': (payload: RoleRequest) => void
}

export type ServerEventName = keyof ServerToClientEvents

export const SERVER_EVENTS = ['notification', 'role_request:created', 'role_request:updated'] as const satisfies readonly ServerEventName[]
