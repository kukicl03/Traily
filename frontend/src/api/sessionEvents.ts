// Event channel between the HTTP client and the auth layer.
// `apiFetch` emits `sessionExpired(token)` when a request that carried `token` fails with
// 401 UNAUTHORIZED (expired, blocklisted, or the user no longer exists). The AuthProvider ends
// the session only if that token is still the current one, which makes the event idempotent:
// ten parallel 401s, or a late 401 from a previous account, end the session at most once.
// Phase 7: Socket.IO `connect_error: unauthorized` emits the same event.
type Listener = (token: string) => void

const listeners = new Set<Listener>()

export function onSessionExpired(listener: Listener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function emitSessionExpired(token: string) {
  for (const listener of listeners) listener(token)
}
