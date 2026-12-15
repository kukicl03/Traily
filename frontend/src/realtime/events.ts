// Socket.IO contract (docs/API.md §8), typed once so the phase 7 SocketProvider and
// `useSocketEvent` hook cannot drift from it. Server → client only; the client emits nothing
// (all actions go through REST).
//
// Connection (phase 7): `io(env.apiOrigin, { auth: { token } })`, one socket per access token,
// reconnect after login / logout. `connect_error` with "unauthorized" → `emitSessionExpired()`.
import type { Notification, RoleRequest } from '../types/api'

export interface ServerToClientEvents {
  /** Room `user:<id>`: new transit on a followed trail, storm warning, role decision. */
  notification: (payload: Notification) => void
  /** Room `admins`: a hiker asked for the author role. */
  'role_request:created': (payload: RoleRequest) => void
  /** Room `admins`: another admin decided, so the request leaves everyone's pending list. */
  'role_request:updated': (payload: RoleRequest) => void
}

export type ClientToServerEvents = Record<never, never>

export type ServerEventName = keyof ServerToClientEvents
