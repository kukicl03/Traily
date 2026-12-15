// Opens the one live connection of this app instance while somebody is signed in, and passes checked
// events on. Below AuthProvider: the connection follows the session and never the other way round,
// except for "unauthorized", which ends it exactly like a REST 401.
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import { emitSessionExpired } from '../api/sessionEvents'
import { tokenStorage } from '../auth/tokenStorage'
import { useAuth } from '../auth/useAuth'
import { env } from '../config/env'
import { openConnection } from './connection'
import type { ConnectionStatus } from './connection'
import type { ServerEventName } from './events'
import { parseNotification, parseRoleRequest } from './payloads'
import { BusContext, RealtimeContext, createBus } from './realtimeContext'
import type { RealtimeBus, RealtimeState } from './realtimeContext'

/** Shorter interruptions are not mentioned anywhere. */
const OUTAGE_AFTER = 10_000

function forward(bus: RealtimeBus, event: ServerEventName, payload: unknown) {
  if (event === 'notification') {
    const notification = parseNotification(payload)
    if (notification) return bus.emit(event, notification)
  } else {
    const request = parseRoleRequest(payload)
    if (request) return bus.emit(event, request)
  }
  if (import.meta.env.DEV) console.warn(`[Traily] Događaj „${event}“ nema oblik iz API.md i preskočen je.`)
}

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const userId = useAuth().user?.id
  const token = useSyncExternalStore(tokenStorage.subscribe, tokenStorage.get, tokenStorage.get)
  const [bus] = useState(createBus)
  const [status, setStatus] = useState<ConnectionStatus | 'off'>('off')
  const [outage, setOutage] = useState(false)

  // After the Engine has confirmed who the token belongs to; again for every new token.
  useEffect(() => {
    if (!token || userId === undefined || !env.apiOrigin) return
    // The token changes before React closes this connection: events in between belong to nobody.
    const current = () => tokenStorage.get() === token
    const close = openConnection({
      token,
      onStatus: (next) => current() && setStatus(next),
      onEvent: (event, payload) => current() && forward(bus, event, payload),
      onRecovered: () => current() && bus.emit('recovered'),
      onUnauthorized: () => emitSessionExpired(token),
    })
    return () => {
      close()
      setStatus('off')
    }
  }, [token, userId, bus])

  const down = status === 'connecting' || status === 'reconnecting'
  useEffect(() => {
    if (!down) return
    const timer = window.setTimeout(() => setOutage(true), OUTAGE_AFTER)
    return () => {
      window.clearTimeout(timer)
      setOutage(false)
    }
  }, [down])

  const state = useMemo<RealtimeState>(() => ({ status, outage }), [status, outage])
  return (
    <BusContext value={bus}>
      <RealtimeContext value={state}>{children}</RealtimeContext>
    </BusContext>
  )
}
