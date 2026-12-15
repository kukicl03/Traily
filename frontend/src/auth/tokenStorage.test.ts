// Runs in its own file: it re-imports the module, which must not leak into the app tests.
import { expect, it, vi } from 'vitest'
import { fakeJwt } from '../test/renderApp'

it('drops an expired or malformed stored token when the app starts', async () => {
  localStorage.setItem('traily.accessToken', fakeJwt(-60))
  vi.resetModules()
  expect((await import('./tokenStorage')).tokenStorage.get()).toBeNull()
  expect(localStorage.getItem('traily.accessToken')).toBeNull()

  localStorage.setItem('traily.accessToken', 'garbage')
  vi.resetModules()
  expect((await import('./tokenStorage')).tokenStorage.get()).toBeNull()

  const valid = fakeJwt(600)
  localStorage.setItem('traily.accessToken', valid)
  vi.resetModules()
  expect((await import('./tokenStorage')).tokenStorage.get()).toBe(valid)
})
