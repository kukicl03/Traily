// What `io()` returns in tests (setup.ts replaces socket.io-client): every connection the app has
// asked for, in order. Nothing opens by itself; a test plays the Engine's side.
import { FakeSocket } from '../dev/fakeSocket'
import type { Notification } from '../types/api'

export const sockets: (FakeSocket & { token: string; url: string; options: Record<string, unknown> })[] = []

export function fakeIo(url: string, options: { auth: { token: string } } & Record<string, unknown>) {
  const socket = Object.assign(new FakeSocket(), { token: options.auth.token, url, options })
  sockets.push(socket)
  return socket
}

/** Connections that are open or trying to be. */
export const activeSockets = () => sockets.filter((s) => s.active)

const base = { title: 'Server title', message: 'Server message', is_read: false, created_at: '2026-12-15T09:00:00+00:00' }
const marko = { id: 7, first_name: 'Marko', last_name: 'Jović', profile_image_url: null }

export const newTransit = (id: number, overrides: Partial<Notification> = {}) =>
  ({ ...base, id, type: 'new_transit', trail_id: 1, data: { transit_id: id, user: marko }, ...overrides }) as Notification
export const stormWarning = (id: number, data: object = { storm_kind: 'strong_wind', wind_kmh: 72 }) =>
  ({ ...base, id, type: 'storm_warning', trail_id: 1, data }) as Notification
export const roleDecision = (id: number, data: object = { status: 'approved' }) =>
  ({ ...base, id, type: 'role_decision', trail_id: null, data }) as Notification
