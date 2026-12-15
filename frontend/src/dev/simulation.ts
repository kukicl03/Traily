// Development only (`npm run dev:simulation`): plays the Engine's live events and its notification
// routes, in the exact shapes of docs/API.md §2, §7 and §8, because the storm worker, the admin
// routes and `/notifications*` are not finished. Nothing here reaches the Engine or a build, and
// everything is kept in memory until the page is reloaded.
import { ApiError } from '../api/errors'
import type { NotificationsApi } from '../features/notifications/api'
import type { Notification, RoleRequest, RoleRequestStatus, StormKind } from '../types/api'
import { tokenStorage } from '../auth/tokenStorage'
import { FakeSocket } from './fakeSocket'

let socket: FakeSocket | null = null
let nextId = 9_000
let lastSent: [event: string, payload: unknown] | null = null
let routesWork = true
/** What the Engine would have stored, per user, so that it survives a logout. */
const stored = new Map<string, Notification[]>()

const owner = () => {
  try {
    return String(JSON.parse(atob(tokenStorage.get()?.split('.')[1] ?? '')).sub)
  } catch {
    return ''
  }
}
const mine = () => stored.get(owner()) ?? []
const keep = (items: Notification[]) => stored.set(owner(), items)

export function createSimulatedSocket() {
  const created = new FakeSocket()
  const connect = created.connect.bind(created)
  created.connect = () => {
    connect()
    window.setTimeout(() => created.active && created.open(), 150)
    return created
  }
  socket = created
  return created.asSocket()
}

const person = { id: 77, first_name: 'Simulirani', last_name: 'Korisnik', profile_image_url: null }

function build(content: Pick<Notification, 'type' | 'data'>, trailId: number | null): Notification {
  nextId += 1
  return {
    id: nextId,
    title: 'Simulation',
    message: 'Simulated text of the server, never shown.',
    trail_id: trailId,
    is_read: false,
    created_at: new Date().toISOString(),
    ...content,
  } as Notification
}

function send(event: string, payload: unknown) {
  lastSent = [event, payload]
  if (socket?.connected) socket.receive(event, payload)
}
/** As on the Engine: first stored, then sent. Without a connection only the first part happens. */
function notify(n: Notification) {
  keep([n, ...mine()])
  send('notification', n)
}

const transit = (trailId: number) => build({ type: 'new_transit', data: { transit_id: nextId, user: person } }, trailId)
const storm = (trailId: number, kind: StormKind) =>
  build({ type: 'storm_warning', data: kind === 'strong_wind' ? { storm_kind: kind, wind_kmh: 72 } : { storm_kind: kind } }, trailId)

function roleRequest(status: RoleRequestStatus, id = (nextId += 1)): RoleRequest {
  const decided_at = status === 'pending' ? null : new Date().toISOString()
  return {
    id,
    user: { ...person, email: 'simulacija@example.com' },
    status,
    rejection_reason: null,
    created_at: new Date().toISOString(),
    decided_at,
  }
}
let request: RoleRequest | null = null

export const scenarios = {
  transit: (trailId: number) => notify(transit(trailId)),
  storm: (trailId: number, kind: StormKind) => notify(storm(trailId, kind)),
  burst: (trailId: number) => {
    for (let i = 0; i < 4; i++) notify(transit(trailId))
    notify(storm(trailId, 'thunderstorm'))
  },
  /** The same event once more: nothing may happen. */
  repeat: () => lastSent && send(...lastSent),
  /** Written while the user was away: visible only after the list is read again (or the next login). */
  storeOnly: (trailId: number) => keep([storm(trailId, 'heavy_precipitation'), ...mine()]),
  decision: (approved: boolean) =>
    notify(
      build(
        { type: 'role_decision', data: approved ? { status: 'approved' } : { status: 'rejected', rejection_reason: 'Dopunite dnevnik prelazaka.' } },
        null,
      ),
    ),
  requestCreated: () => send('role_request:created', (request = roleRequest('pending'))),
  requestDecided: () => request && send('role_request:updated', roleRequest('approved', request.id)),
  broken: () => send('notification', { id: 'nije broj', type: 'storm_warning', data: null }),
  drop: () => socket?.connected && socket.drop(),
  restore: () => socket && !socket.connected && socket.open(),
  setRoutesWork: (work: boolean) => (routesWork = work),
}

async function answer<T>(value: () => T): Promise<T> {
  await new Promise((resolve) => window.setTimeout(resolve, 200))
  if (!routesWork) throw new ApiError(501, 'NOT_IMPLEMENTED', 'Simulated stub')
  return value()
}

export const simulatedApi: NotificationsApi = {
  list: ({ page = 1, per_page = 20, unread }) =>
    answer(() => {
      const all = mine().filter((n) => !unread || !n.is_read)
      return {
        items: all.slice((page - 1) * per_page, page * per_page),
        page,
        per_page,
        total: all.length,
        unread_count: mine().filter((n) => !n.is_read).length,
      }
    }),
  markRead: (id) => answer(() => void keep(mine().map((n) => (n.id === id ? { ...n, is_read: true } : n)))),
  markAllRead: () => answer(() => void keep(mine().map((n) => ({ ...n, is_read: true })))),
}
