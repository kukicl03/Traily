// The connection by itself: one socket per token, who reconnects, and what never happens after close.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { activeSockets, sockets } from '../test/sockets'
import { openConnection } from './connection'

function open(token = 'token-a') {
  const on = { onStatus: vi.fn(), onEvent: vi.fn(), onRecovered: vi.fn(), onUnauthorized: vi.fn() }
  const close = openConnection({ token, ...on })
  return { ...on, close }
}
async function opened() {
  const connection = open()
  await vi.waitFor(() => expect(sockets).toHaveLength(1))
  return { ...connection, socket: sockets[0] }
}

beforeEach(async () => {
  await import('socket.io-client')
  vi.useFakeTimers()
  vi.spyOn(Math, 'random').mockReturnValue(0.5) // delays of exactly 1 s, 2 s, 4 s …
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('openConnection', () => {
  it('connects to the Engine once, with the token in `auth` and an unshared manager', async () => {
    const c = await opened()
    expect(c.socket).toMatchObject({ url: 'http://engine.test', token: 'token-a', connects: 1 })
    expect(c.socket.options).toMatchObject({ forceNew: true, autoConnect: false })
    expect(c.onStatus).toHaveBeenLastCalledWith('connecting')
    c.socket.open()
    expect(c.onStatus).toHaveBeenLastCalledWith('connected')
    expect(c.onRecovered).not.toHaveBeenCalled()
    c.close()
  })

  it('closed before the library has loaded: never connects', async () => {
    open().close()
    await vi.advanceTimersByTimeAsync(60_000)
    expect(activeSockets()).toHaveLength(0)
  })

  it('a lost connection is left to the client library; afterwards it reports the recovery', async () => {
    const c = await opened()
    c.socket.open()
    c.socket.drop()
    expect(c.onStatus).toHaveBeenLastCalledWith('reconnecting')
    await vi.advanceTimersByTimeAsync(120_000)
    expect(c.socket.connects).toBe(1)
    c.socket.open()
    expect(c.onRecovered).toHaveBeenCalledTimes(1)
    c.close()
  })

  it('closed or refused by the Engine: tries again by itself, with growing delays', async () => {
    const c = await opened()
    c.socket.open()
    c.socket.drop(true)
    await vi.advanceTimersByTimeAsync(999)
    expect(c.socket.connects).toBe(1)
    await vi.advanceTimersByTimeAsync(1)
    expect(c.socket.connects).toBe(2)
    c.socket.refuse('server error')
    await vi.advanceTimersByTimeAsync(1_999)
    expect(c.socket.connects).toBe(2)
    await vi.advanceTimersByTimeAsync(1)
    expect(c.socket.connects).toBe(3)
    c.close()
  })

  it('"unauthorized" ends it: reported once, never retried', async () => {
    const c = await opened()
    c.socket.refuse('unauthorized')
    await vi.advanceTimersByTimeAsync(120_000)
    expect(c.onUnauthorized).toHaveBeenCalledTimes(1)
    expect(c.socket.connects).toBe(1)
    c.close()
  })

  it('registers every event once and removes all of them on close', async () => {
    const c = await opened()
    const events = ['connect', 'connect_error', 'disconnect', 'notification', 'role_request:created', 'role_request:updated']
    c.socket.open()
    c.socket.drop()
    c.socket.open()
    expect(events.map(c.socket.listenerCount)).toEqual([1, 1, 1, 1, 1, 1])
    c.close()
    expect(events.map(c.socket.listenerCount)).toEqual([0, 0, 0, 0, 0, 0])
    expect(c.socket.active).toBe(false)
  })

  it('a retry that is waiting is cancelled by close', async () => {
    const c = await opened()
    c.socket.refuse('server error')
    c.close()
    await vi.advanceTimersByTimeAsync(120_000)
    expect(c.socket.connects).toBe(1)
  })
})
