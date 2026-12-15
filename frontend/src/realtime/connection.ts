// One authenticated Socket.IO connection, without React (docs/API.md §8). It lives as long as one
// access token: a new token means a new connection, so an old token is never sent again.
//
// Who reconnects:
// - network failures: socket.io-client itself, with growing randomized delays;
// - the Engine closed the connection or refused it for another reason: the client library does not
//   retry that (`socket.active` is false), so this file does, with the same kind of delays;
// - "unauthorized": nobody. The token is no longer valid, which ends the session like a REST 401.
import type { Socket } from 'socket.io-client'
import { env } from '../config/env'
import { SERVER_EVENTS } from './events'
import type { ServerEventName } from './events'

export type ConnectionStatus = 'connecting' | 'connected' | 'reconnecting'

/** The part of the client's Socket this app uses; the development simulation implements it too. */
export type RealtimeSocket = Pick<Socket, 'active' | 'on' | 'off' | 'connect' | 'disconnect'>

const MIN_DELAY = 1_000
const MAX_DELAY = 15_000
/** Connecting longer than this counts as an interruption: something may have been sent meanwhile. */
const SLOW_CONNECT = 3_000

async function createSocket(token: string): Promise<RealtimeSocket> {
  if (import.meta.env.DEV && env.simulateRealtime) {
    const { createSimulatedSocket } = await import('../dev/simulation')
    return createSimulatedSocket()
  }
  // Loaded only for signed-in users.
  const { io } = await import('socket.io-client')
  return io(env.apiOrigin ?? '', {
    auth: { token },
    autoConnect: false,
    // The library shares connections per origin; a shared one would keep the previous token.
    forceNew: true,
    reconnectionDelay: MIN_DELAY,
    reconnectionDelayMax: MAX_DELAY,
  }) as RealtimeSocket
}

interface ConnectionOptions {
  token: string
  onStatus: (status: ConnectionStatus) => void
  onEvent: (event: ServerEventName, payload: unknown) => void
  /** Connected again, or only after a long wait: events may have been missed. */
  onRecovered: () => void
  onUnauthorized: () => void
}

/** Opens the connection and returns the function that closes it for good. */
export function openConnection({ token, onStatus, onEvent, onRecovered, onUnauthorized }: ConnectionOptions): () => void {
  let socket: RealtimeSocket | null = null
  let closed = false
  let timer: number | undefined
  let attempt = 0
  let waitingSince: number | null = Date.now()
  let connectedBefore = false

  const retryLater = () => {
    window.clearTimeout(timer)
    const delay = Math.min(MIN_DELAY * 2 ** attempt, MAX_DELAY)
    attempt += 1
    timer = window.setTimeout(() => (socket ? socket.connect() : start()), delay * (0.75 + Math.random() / 2))
  }
  const lost = () => {
    waitingSince ??= Date.now()
    onStatus('reconnecting')
  }

  const start = () => {
    createSocket(token).then(
      (created) => {
        // Closed while the library was loading (StrictMode, a quick logout): never connect.
        if (closed) return
        socket = created
        created.on('connect', () => {
          if (closed) return
          const missed = connectedBefore || (waitingSince !== null && Date.now() - waitingSince > SLOW_CONNECT)
          attempt = 0
          waitingSince = null
          connectedBefore = true
          onStatus('connected')
          if (missed) onRecovered()
        })
        created.on('connect_error', (error: Error) => {
          if (closed) return
          if (error.message === 'unauthorized') {
            onUnauthorized()
            return
          }
          lost()
          if (!created.active) retryLater()
        })
        created.on('disconnect', () => {
          if (closed) return
          lost()
          if (!created.active) retryLater()
        })
        for (const event of SERVER_EVENTS)
          created.on(event, (payload: unknown) => {
            if (!closed) onEvent(event, payload)
          })
        created.connect()
      },
      () => {
        if (closed) return
        lost()
        retryLater()
      },
    )
  }

  onStatus('connecting')
  start()

  return () => {
    closed = true
    window.clearTimeout(timer)
    socket?.off()
    socket?.disconnect()
    socket = null
  }
}
