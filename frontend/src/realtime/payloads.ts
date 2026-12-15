// What arrives over the socket (and from GET /notifications) is checked before the app uses it: an
// unexpected shape is dropped, never rendered and never allowed to throw. By hand rather than with
// Zod, which stays out of the initial bundle (see config/env.ts).
import type { Notification, RoleRequest, StormKind, UserSummary } from '../types/api'

type Raw = Record<string, unknown>

const isRaw = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v)
const isId = (v: unknown): v is number => Number.isInteger(v) && (v as number) > 0
const isMoment = (v: unknown): v is string => typeof v === 'string' && !Number.isNaN(Date.parse(v))

const STORM_KINDS = new Set<unknown>(['thunderstorm', 'strong_wind', 'heavy_precipitation'] satisfies StormKind[])

const isPerson = (v: unknown): v is UserSummary & Raw =>
  isRaw(v) &&
  isId(v.id) &&
  typeof v.first_name === 'string' &&
  typeof v.last_name === 'string' &&
  (v.profile_image_url === null || typeof v.profile_image_url === 'string')

function dataFits(type: unknown, data: unknown): boolean {
  if (!isRaw(data)) return false
  if (type === 'new_transit') return isPerson(data.user)
  if (type === 'storm_warning') return STORM_KINDS.has(data.storm_kind)
  if (type === 'role_decision') return data.status === 'approved' || data.status === 'rejected'
  return false // a type this version does not know
}

export function parseNotification(value: unknown): Notification | null {
  if (!isRaw(value) || !isId(value.id) || !isMoment(value.created_at) || typeof value.is_read !== 'boolean') return null
  if (value.trail_id !== null && !isId(value.trail_id)) return null
  return dataFits(value.type, value.data) ? (value as unknown as Notification) : null
}

export function parseRoleRequest(value: unknown): RoleRequest | null {
  if (!isRaw(value) || !isId(value.id) || !isMoment(value.created_at) || !isPerson(value.user)) return null
  const known = value.status === 'pending' || value.status === 'approved' || value.status === 'rejected'
  return known ? (value as unknown as RoleRequest) : null
}
