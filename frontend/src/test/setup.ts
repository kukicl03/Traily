import { afterAll, afterEach, beforeAll, vi } from 'vitest'
import { cleanup, configure } from '@testing-library/react'
import { server } from './server'
import { sockets } from './sockets'

// No test opens a real connection; see sockets.ts.
vi.mock('socket.io-client', async () => ({ io: (await import('./sockets')).fakeIo }))

// jsdom does not implement scrolling; ScrollRestoration calls it on every navigation.
window.scrollTo = () => {}
Element.prototype.scrollIntoView = () => {}

// jsdom has no modal dialogs; `open` is all the tests need (focus and inertness are checked in a browser).
HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.open = true
}
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
  this.open = false
}

// Debounced search plus a retried request can take over a second when all files run in parallel.
configure({ asyncUtilTimeout: 4000 })

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  server.resetHandlers()
  cleanup()
  sockets.length = 0
})
afterAll(() => server.close())
