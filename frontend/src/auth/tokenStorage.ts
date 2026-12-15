// Access-token storage (IMPLEMENTATION_PLAN.md §6, decision 2: localStorage).
//
// Backend contract: one access JWT (Flask-JWT-Extended, `exp` = 60 min by default, `jti` for the
// Redis blocklist), sent in the Authorization header. No refresh token, no cookie. So:
// - httpOnly cookies are not an option without backend changes;
// - localStorage survives reloads and is shared by tabs (one session per browser), but any script
//   running on the origin can read it (XSS). Mitigations: no `dangerouslySetInnerHTML`, no
//   third-party scripts or runtime CDNs, the token is never logged, and it expires in 60 minutes;
// - sessionStorage would limit exposure to one tab but log the user out on every new tab.
//
// The payload is decoded only to read `exp` (for the expiry timer). It is NOT verified here:
// the Engine verifies every request, and the client never trusts claims for authorization.

const KEY = 'traily.accessToken'
/** Treat a token as expired this long before `exp`, to avoid racing the server's clock. */
const SKEW_MS = 10_000

type Listener = () => void

/** Reads `exp` (seconds) from a JWT without verifying it; null if the token is malformed. */
export function readExpiry(token: string): number | null {
  try {
    const part = token.split('.')[1]
    if (!part) return null
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '='))
    const exp: unknown = JSON.parse(json).exp
    return typeof exp === 'number' ? exp : null
  } catch {
    return null
  }
}

/** Milliseconds until the token should be treated as expired (≤ 0: already expired). */
export function msUntilExpiry(token: string, now = Date.now()): number {
  const exp = readExpiry(token)
  return exp === null ? 0 : exp * 1000 - SKEW_MS - now
}

function safeRead(): string | null {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null // storage disabled (privacy mode): behave as logged out
  }
}

function safeWrite(token: string | null) {
  try {
    if (token) localStorage.setItem(KEY, token)
    else localStorage.removeItem(KEY)
  } catch {
    // Storage unavailable: the session still works in memory for this tab.
  }
}

function usable(token: string | null): string | null {
  return token && msUntilExpiry(token) > 0 ? token : null
}

let current = usable(safeRead())
if (!current) safeWrite(null) // drop an expired or malformed leftover silently

const listeners = new Set<Listener>()
const externalListeners = new Set<Listener>()

function notify(set: Set<Listener>) {
  for (const l of set) l()
}

if (typeof window !== 'undefined') {
  // Another tab logged in, switched account or logged out.
  window.addEventListener('storage', (event) => {
    if (event.key !== KEY && event.key !== null) return
    const next = usable(safeRead())
    if (next === current) return
    current = next
    notify(externalListeners)
    notify(listeners)
  })
}

export const tokenStorage = {
  get: () => current,
  set(token: string) {
    current = token
    safeWrite(token)
    notify(listeners)
  },
  clear() {
    if (current === null) return
    current = null
    safeWrite(null)
    notify(listeners)
  },
  /** For useSyncExternalStore. */
  subscribe(listener: Listener) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
  /** Fires only for changes made in another tab (account switch / logout elsewhere). */
  onExternalChange(listener: Listener) {
    externalListeners.add(listener)
    return () => {
      externalListeners.delete(listener)
    }
  },
}
