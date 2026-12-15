import { beforeEach, describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { tokenStorage } from '../auth/tokenStorage'
import { fakeJwt, makeUser, renderApp } from '../test/renderApp'
import { API, server } from '../test/server'
import { makeTrail, trailsHandlers } from '../test/trails'
import type { TrailDetail } from '../types/api'

const best = makeTrail(1, { name: 'Midžor', average_rating: 4.8, rating_count: 12 })
const data = [makeTrail(2), best, makeTrail(3, { name: 'Trem', average_rating: 4.1, rating_count: 3 })]

const detail: TrailDetail = {
  ...best,
  peak_latitude: 43.4,
  peak_longitude: 22.7,
  recommended_season: 'summer',
  recommended_start_time: 'morning',
  group_size_min: 2,
  group_size_max: 8,
  equipment: 'Štapovi',
  steps: ['Babin zub', 'Vrh'],
  tags: { is_marked: true, has_water_source: false, has_mountain_hut: false, kid_friendly: false, pets_allowed: false },
  followers_count: 4,
  my_rating: null,
  is_favorite: false,
  is_following: false,
  can_edit: false,
  created_at: '2026-11-01T10:00:00+00:00',
  updated_at: '2026-11-01T10:00:00+00:00',
}

const notReady = () => HttpResponse.json({ error: { code: 'NOT_IMPLEMENTED', message: 'x' } }, { status: 501 })
const region = (name: string) => within(screen.getByRole('region', { name }))

function setup(trails = data) {
  server.use(
    ...trailsHandlers(trails).handlers,
    http.get(`${API}/trails/popular`, notReady),
    http.get(`${API}/trails/1`, () => HttpResponse.json(detail)),
    http.get(`${API}/trails/1/transits`, () =>
      HttpResponse.json({ items: [], page: 1, per_page: 1, total: 0, record: null }),
    ),
    http.get(`${API}/trails/1/weather`, () => HttpResponse.error()),
  )
}

beforeEach(() => {
  localStorage.clear()
  tokenStorage.clear()
})

describe('početna', () => {
  it('shows the best rated trails while /trails/popular is 501, without unrated ones', async () => {
    setup()
    renderApp('/')
    const section = region('Najbolje ocenjene staze')
    expect((await section.findByRole('link', { name: 'Midžor' })).getAttribute('href')).toBe('/staze/1')
    expect(section.getAllByRole('article')).toHaveLength(2)
    expect(section.queryByText('Staza 2')).toBeNull()
  })

  it('uses the popular list, and its name, once the Engine serves it', async () => {
    setup()
    server.use(http.get(`${API}/trails/popular`, () => HttpResponse.json([best])))
    renderApp('/')
    await screen.findByRole('region', { name: 'Popularne staze' })
  })

  it('features the first trail; a failed forecast does not break it', async () => {
    setup()
    renderApp('/')
    const section = within(await screen.findByRole('region', { name: 'Midžor' }))
    await section.findByText('Prognoza trenutno nije dostupna')
    expect(section.getByText('Babin zub')).toBeTruthy()
    expect(section.getByText('Još niko nije zabeležio prelazak ove staze.')).toBeTruthy()
  })

  it('invents nothing when there are no trails', async () => {
    setup([])
    renderApp('/')
    await screen.findByRole('heading', { name: 'Još nema ocenjenih staza' })
    await screen.findByRole('heading', { name: 'Još nema objavljenih staza' })
    expect(screen.queryAllByRole('article')).toHaveLength(0)
    expect(screen.queryByText('Izdvojena staza')).toBeNull()
  })

  it('carries the hero search to /staze', async () => {
    setup()
    const user = userEvent.setup()
    const { location } = renderApp('/')
    const form = within(screen.getByRole('search', { name: 'Pretraga staza' }))
    await form.findByRole('option', { name: 'Rtanj' })
    await user.type(form.getByLabelText('Staza ili vrh'), 'trem')
    await user.selectOptions(form.getByLabelText('Planinski masiv'), 'Rtanj')
    await user.click(form.getByRole('radio', { name: 'Zahtevna' }))
    await user.click(form.getByRole('button', { name: 'Pretraži staze' }))
    await waitFor(() => expect(location()).toBe('/staze?q=trem&masiv=8&tezina=hard'))
  })

  it('offers "Objavi stazu" to authors only', async () => {
    for (const role of ['hiker', 'author'] as const) {
      setup()
      tokenStorage.set(fakeJwt())
      server.use(http.get(`${API}/auth/me`, () => HttpResponse.json(makeUser({ role }))))
      const { unmount } = renderApp('/')
      await screen.findByRole('button', { name: 'Nalog: Ana Petrović' })
      expect(screen.queryAllByRole('link', { name: 'Objavi stazu' }).length > 0).toBe(role === 'author')
      unmount()
    }
  })
})
