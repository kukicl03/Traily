// Role and permission checks for the UI (IMPLEMENTATION_PLAN.md §6).
// UX only: they decide what to show. The Engine enforces every rule again (`role_required`,
// ownership checks) and its 403 is always handled; never rely on these for security.
// Role ids are the backend's (`app/models/enums.py`): hiker, author, admin.
// Mirrors `role_required`: an admin passes every role check.
import type { Role, User } from '../types/api'

type MaybeUser = Pick<User, 'id' | 'role'> | null | undefined

export function hasRole(user: MaybeUser, roles: readonly Role[]): boolean {
  if (!user) return false
  return user.role === 'admin' || roles.includes(user.role)
}

export const can = {
  /** POST /trails is `role_required(AUTHOR)`. */
  createTrail: (user: MaybeUser) => hasRole(user, ['author']),
  accessAdmin: (user: MaybeUser) => user?.role === 'admin',
  /** POST /role-requests is for hikers. */
  requestAuthorRole: (user: MaybeUser) => user?.role === 'hiker',
  /** The API says who may edit a trail (`can_edit`, true only for its author). */
  editTrail: (trail: { can_edit: boolean }) => trail.can_edit,
  /** Logged in and not the trail's author (API.md §6, rating). */
  rateTrail: (user: MaybeUser, trail: { author: { id: number } }) => !!user && user.id !== trail.author.id,
  /** Own transits and comments only. */
  manageOwn: (user: MaybeUser, item: { user: { id: number } }) => !!user && user.id === item.user.id,
}
