// A tiny event channel between the data layer and the (phase 2) auth layer.
// The QueryClient emits `sessionExpired` whenever a request fails with 401 UNAUTHORIZED; the
// AuthProvider will subscribe, clear the token and cache, and redirect to /prijava?next=...
// The Socket.IO `connect_error: unauthorized` (phase 7) emits the same event.
type Listener = () => void

const listeners = new Set<Listener>()

export function onSessionExpired(listener: Listener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function emitSessionExpired() {
  for (const listener of listeners) listener()
}
