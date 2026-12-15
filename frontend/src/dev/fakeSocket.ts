// A stand-in for the Socket.IO client's Socket, for the development simulation and for tests. It
// speaks to nobody: `receive`, `open`, `drop` and `refuse` play the Engine's side. Not in builds.
import type { RealtimeSocket } from '../realtime/connection'

type Listener = (...args: unknown[]) => void

export class FakeSocket {
  active = false
  connected = false
  connects = 0
  disconnects = 0
  private listeners = new Map<string, Set<Listener>>()

  on(event: string, listener: Listener) {
    const set = this.listeners.get(event) ?? new Set()
    this.listeners.set(event, set.add(listener))
    return this
  }
  off() {
    this.listeners.clear()
    return this
  }
  connect() {
    this.connects += 1
    this.active = true
    return this
  }
  disconnect() {
    this.disconnects += 1
    this.active = false
    this.connected = false
    return this
  }

  listenerCount = (event: string) => this.listeners.get(event)?.size ?? 0
  receive(event: string, payload?: unknown) {
    for (const listener of this.listeners.get(event) ?? []) listener(payload)
  }
  /** The Engine accepts the connection. */
  open() {
    this.connected = true
    this.receive('connect')
  }
  /** The connection is lost. The real client keeps trying, unless the Engine closed it. */
  drop(byServer = false) {
    this.connected = false
    this.active = !byServer
    this.receive('disconnect', byServer ? 'io server disconnect' : 'transport close')
  }
  /** The Engine refuses the connection: the real client does not try again by itself. */
  refuse(message: string) {
    this.active = false
    this.receive('connect_error', new Error(message))
  }

  asSocket = () => this as unknown as RealtimeSocket
}
