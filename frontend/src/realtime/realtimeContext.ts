import { createContext } from 'react'
import type { ConnectionStatus } from './connection'
import type { ServerToClientEvents } from './events'

export interface RealtimeEvents extends ServerToClientEvents {
  /** Not from the Engine: the connection is back, and events may have been missed meanwhile. */
  recovered: () => void
}

type Handler<E extends keyof RealtimeEvents> = RealtimeEvents[E]

/** Checked events on their way to the features. It outlives single connections. */
export interface RealtimeBus {
  on: <E extends keyof RealtimeEvents>(event: E, handler: Handler<E>) => () => void
  emit: <E extends keyof RealtimeEvents>(event: E, ...args: Parameters<Handler<E>>) => void
}

export function createBus(): RealtimeBus {
  const handlers = new Map<string, Set<(...args: never[]) => void>>()
  return {
    on(event, handler) {
      const set = handlers.get(event) ?? new Set()
      handlers.set(event, set.add(handler))
      return () => {
        set.delete(handler)
      }
    },
    emit(event, ...args) {
      for (const handler of handlers.get(event) ?? []) {
        try {
          ;(handler as (...a: unknown[]) => void)(...args)
        } catch (error) {
          // One failing feature must not stop the others. No payload in the log: it is private.
          console.error(`[Traily] Obrada događaja „${event}“ nije uspela.`, error instanceof Error ? error.message : '')
        }
      }
    },
  }
}

export interface RealtimeState {
  /** `off`: nobody is signed in, so there is nothing to connect. */
  status: ConnectionStatus | 'off'
  /** The connection has been down long enough to be worth saying. */
  outage: boolean
}

export const BusContext = createContext<RealtimeBus | null>(null)
export const RealtimeContext = createContext<RealtimeState>({ status: 'off', outage: false })
