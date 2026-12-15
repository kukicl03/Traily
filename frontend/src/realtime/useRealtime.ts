import { use, useEffect, useEffectEvent } from 'react'
import { BusContext, RealtimeContext } from './realtimeContext'
import type { RealtimeEvents } from './realtimeContext'

/** State of the live connection, for a quiet note where live news is shown. */
export const useRealtime = () => use(RealtimeContext)

/**
 * Subscribes to one event for as long as the component is mounted. The handler may change between
 * renders without a new subscription. Payloads are already checked (payloads.ts).
 */
export function useSocketEvent<E extends keyof RealtimeEvents>(event: E, handler: RealtimeEvents[E]) {
  const bus = use(BusContext)
  const onEvent = useEffectEvent((...args: unknown[]) => (handler as (...a: unknown[]) => void)(...args))
  useEffect(() => bus?.on(event, ((...args: unknown[]) => onEvent(...args)) as RealtimeEvents[E]), [bus, event])
}
