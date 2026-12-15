// The browser says it is offline: requests are still sent, so a failure is shown and nothing only looks saved.
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { act, screen, waitFor } from '@testing-library/react'
import { onlineManager } from '@tanstack/react-query'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { queryKeys } from '../api/queryKeys'
import { tokenStorage } from '../auth/tokenStorage'
import { memberApp } from '../test/member'
import { renderApp } from '../test/renderApp'
import { API, server } from '../test/server'
import { makeTrail } from '../test/trails'

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  tokenStorage.clear()
})
afterEach(() => onlineManager.setOnline(true))

describe('bez mreže', () => {
  it('takes a favourite back and says why', async () => {
    memberApp()
    renderApp('/staze/1')
    const add = await screen.findByRole('button', { name: 'Dodaj u omiljene' })
    onlineManager.setOnline(false)
    server.use(http.put(`${API}/trails/1/favorite`, () => HttpResponse.error()))
    await userEvent.setup().click(add)
    expect(await screen.findByText(/Omiljene nisu izmenjene.*Server nije dostupan/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Dodaj u omiljene' })).toBeTruthy()
  })

  it('shows an error with a retry instead of an endless skeleton', async () => {
    onlineManager.setOnline(false)
    server.use(http.get(`${API}/trails*`, () => HttpResponse.error()), http.get(`${API}/mountain-ranges`, () => HttpResponse.error()))
    renderApp('/staze')
    expect(await screen.findByRole('heading', { name: 'Staze nisu učitane' }, { timeout: 4000 })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Pokušaj ponovo' })).toBeTruthy()
  })

  it('still works when the Engine answers, e.g. on this machine', async () => {
    onlineManager.setOnline(false)
    memberApp({ favorites: [makeTrail(2)] })
    renderApp('/omiljene')
    expect(await screen.findByRole('link', { name: 'Staza 2' })).toBeTruthy()
  })

  it('keeps a loaded list on the screen when refreshing it fails', async () => {
    memberApp({ favorites: [makeTrail(2)] })
    const { queryClient } = renderApp('/omiljene')
    await screen.findByRole('link', { name: 'Staza 2' })
    server.use(http.get(`${API}/users/me/favorites`, () => HttpResponse.error()))
    await act(() => queryClient.invalidateQueries({ queryKey: queryKeys.me.favorites() }))
    await waitFor(() => expect(queryClient.getQueryState(queryKeys.me.favorites())?.status).toBe('error'))
    expect(screen.getByRole('link', { name: 'Staza 2' })).toBeTruthy()
  })
})
