// Where to go after authentication. `next` comes from the URL, so it is untrusted: only a path
// on this origin is accepted (no `//host`, no `/\host`, no scheme), and never the auth pages
// themselves, which would loop.
import { paths } from '../app/paths'

const AUTH_PAGES = [paths.login, paths.register]

export function safeNext(next: string | null | undefined): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return paths.home
  const pathname = next.split(/[?#]/)[0]
  if (AUTH_PAGES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return paths.home
  return next
}

/** `/prijava?next=/dnevnik` (plus an optional reason shown on the login page). */
export function loginUrl(next: string, reason?: 'istekla'): string {
  const params = new URLSearchParams()
  const target = safeNext(next)
  if (target !== paths.home) params.set('next', target)
  if (reason) params.set('sesija', reason)
  const query = params.toString()
  return query ? `${paths.login}?${query}` : paths.login
}
