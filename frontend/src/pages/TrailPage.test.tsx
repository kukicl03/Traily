import { beforeEach, describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, delay, http } from 'msw'
import { tokenStorage } from '../auth/tokenStorage'
import { difficultyLabel } from '../i18n/labels'
import { fakeJwt, makeUser, renderApp } from '../test/renderApp'
import { API, server } from '../test/server'
import { apiError, makeComment, makeTrailDetail, makeTransit, trailPageHandlers, weather } from '../test/trailDetail'
import type { Difficulty } from '../types/api'

function setup(...args: Parameters<typeof trailPageHandlers>) {
  const page = trailPageHandlers(...args)
  server.use(...page.handlers)
  return page
}

function signIn() {
  tokenStorage.set(fakeJwt())
  server.use(http.get(`${API}/auth/me`, () => HttpResponse.json(makeUser())))
}

const title = () => screen.findByRole('heading', { level: 1, name: 'Uspon na Midžor' })
const region = (name: string) => within(screen.getByRole('region', { name }))
const forecast = () => region('Uslovi na vrhu')

beforeEach(() => {
  localStorage.clear()
  tokenStorage.clear()
})

describe('podaci o stazi', () => {
  it('shows every field, with total ascent apart from the highest point', async () => {
    setup()
    renderApp('/staze/1')
    const header = within((await title()).closest('header')!)

    const figures = header.getAllByRole('definition').map((d) => d.textContent)
    expect(header.getAllByRole('term').map((t) => t.textContent)).toEqual(['Dužina', 'Ukupan uspon', 'Najviša tačka', 'Trajanje'])
    expect(figures).toEqual(['14,5km', '+820m', '2.169m', '6 h'])
    expect(header.getByText('Srednja')).toBeTruthy()
    expect(header.getByText('Uspon na vrh')).toBeTruthy()
    expect(header.getByRole('link', { name: /4,8 \( ?12 ocena\)/ })).toBeTruthy()
    expect(header.getByRole('link', { name: 'Marko Ilić' }).getAttribute('href')).toBe('/autori/5')
    expect(header.getByRole('link', { name: 'Stara planina' }).getAttribute('href')).toBe('/staze?masiv=1')

    expect(region('Ruta po deonicama').getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      '1Babin zub',
      '2Greben',
      '3Midžor',
    ])
    const before = region('Pre polaska')
    for (const text of ['Štapovi i jakna za vetar', 'Leto', 'Rano jutro', '2–12 osoba']) expect(before.getByText(text)).toBeTruthy()
    expect(before.getByText(/43,3950° severno/).textContent).toContain('22,6780° istočno')
    expect(region('Na stazi').getAllByRole('definition').map((d) => d.textContent)).toEqual([
      'Da',
      'Nije navedeno',
      'Da',
      'Nije navedeno',
      'Nije navedeno',
    ])
    expect(screen.getByRole('img', { name: 'Uspon na Midžor, Stara planina' })).toBeTruthy()
    expect(document.title).toBe('Uspon na Midžor – Traily')
  })

  it('asks for the trail and its three sections once each', async () => {
    const { requests } = setup()
    renderApp('/staze/1')
    await title()
    await forecast().findByText('25,4 km')
    await screen.findByText('Još nema komentara')
    expect([...requests].sort()).toEqual([
      'GET /trails/1',
      'GET /trails/1/comments',
      'GET /trails/1/transits',
      'GET /trails/1/weather',
    ])
  })

  it('stays complete when the author left out optional fields', async () => {
    setup({
      trail: makeTrailDetail({ image_url: null, average_rating: null, rating_count: 0, steps: [], equipment: ' ', group_size_min: 1, group_size_max: 1 }),
    })
    renderApp('/staze/1')
    await title()
    expect(screen.queryByRole('img', { name: /Uspon na Midžor/ })).toBeNull()
    expect(screen.getByText('Još nema ocena')).toBeTruthy()
    expect(screen.getByText('Autor nije opisao deonice ove staze.')).toBeTruthy()
    expect(screen.getByText('Autor nije naveo potrebnu opremu.')).toBeTruthy()
    expect(screen.getByText('1 osoba')).toBeTruthy()
    expect(screen.getByText('Ovu stazu još niko nije ocenio.')).toBeTruthy()
  })

  it.each(Object.entries(difficultyLabel) as [Difficulty, string][])('names the difficulty %s in words', async (difficulty, label) => {
    setup({ trail: makeTrailDetail({ difficulty }) })
    renderApp('/staze/1')
    expect(within((await title()).closest('header')!).getByText(label)).toBeTruthy()
  })
})

describe('staza koja se ne može prikazati', () => {
  it('shows 404 for a missing trail, even though its sections fail too', async () => {
    server.use(http.get(`${API}/trails/77`, () => apiError(404, 'NOT_FOUND')), http.get(`${API}/trails/77/*`, () => apiError(404, 'NOT_FOUND')))
    renderApp('/staze/77')
    expect(await screen.findByRole('heading', { name: 'Ova staza ne postoji' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Otvori registar staza' }).getAttribute('href')).toBe('/staze')
  })

  it.each(['abc', '0', '1.5', '-1'])('does not ask the Engine about /staze/%s', async (id) => {
    const { requests } = setup()
    renderApp(`/staze/${id}`)
    expect(await screen.findByRole('heading', { name: 'Ova staza ne postoji' })).toBeTruthy()
    expect(requests).toEqual([])
  })

  it('offers a retry after a failed request and then shows the trail', async () => {
    const { handlers } = setup()
    server.use(http.get(`${API}/trails/1`, () => HttpResponse.error()))
    renderApp('/staze/1')
    expect(await screen.findByRole('heading', { name: 'Staza nije učitana' })).toBeTruthy()
    expect(screen.getByRole('alert').textContent).toContain('Server nije dostupan')
    server.use(...handlers)
    await userEvent.click(screen.getByRole('button', { name: 'Pokušaj ponovo' }))
    expect(await title()).toBeTruthy()
  })

  it.each([
    [403, 'FORBIDDEN', 'Nemate dozvolu za ovu radnju.'],
    [501, 'NOT_IMPLEMENTED', 'Funkcija još nije dostupna'],
  ])('explains %i without offering a pointless retry', async (status, code, text) => {
    setup()
    server.use(http.get(`${API}/trails/1`, () => apiError(status, code)))
    renderApp('/staze/1')
    expect((await screen.findByRole('alert')).textContent).toContain(text)
    expect(screen.queryByRole('button', { name: 'Pokušaj ponovo' })).toBeNull()
  })
})

describe('prognoza na vrhu', () => {
  it('live: the reading, three days and the time of the update', async () => {
    setup()
    renderApp('/staze/1')
    await title()
    expect(await forecast().findByText('25,4 km')).toBeTruthy()
    expect(forecast().getByText('Sada').parentElement!.textContent).toContain('−8,4°C')
    expect(within(forecast().getByRole('list', { name: 'Prognoza za naredna tri dana' })).getAllByRole('listitem')).toHaveLength(3)
    expect(forecast().getByText(/Ažurirano u \d{2}:\d{2}/)).toBeTruthy()
    expect(forecast().queryByText(/možda nisu aktuelni/)).toBeNull()
  })

  it('stale: keeps the data, warns in words and announces it', async () => {
    setup({ weather: weather.stale })
    renderApp('/staze/1')
    await title()
    expect(await forecast().findByText(/Podaci možda nisu aktuelni\. .*od 1\. 12\. 2026/)).toBeTruthy()
    expect(forecast().getByText('25,4 km')).toBeTruthy()
    expect(forecast().queryByText('Sada')).toBeNull()
    expect(screen.getByText('Prikazana je poslednja sačuvana prognoza. Podaci možda nisu aktuelni.').getAttribute('role')).toBe('status')
  })

  it('stale without a time: does not make one up', async () => {
    setup({ weather: { ...weather.stale, fetched_at: null } })
    renderApp('/staze/1')
    await title()
    expect((await forecast().findByText(/Podaci možda nisu aktuelni/)).textContent).toMatch(/sačuvanu prognozu\.$/)
  })

  it('unavailable: one request, one more per click, and the rest of the page works', async () => {
    const { world, count } = setup({ weather: weather.unavailable, comments: [makeComment(1)] })
    renderApp('/staze/1')
    await title()
    expect(await forecast().findByText('Prognoza trenutno nije dostupna')).toBeTruthy()
    expect(await screen.findByText('Komentar 1')).toBeTruthy()
    expect(count('GET /trails/1/weather')).toBe(1)

    world.weather = weather.live
    await userEvent.click(forecast().getByRole('button', { name: 'Proveri ponovo' }))
    expect(await forecast().findByText('25,4 km')).toBeTruthy()
    expect(count('GET /trails/1/weather')).toBe(2)
  })

  it('a failed request stays inside the panel, is not retried by itself and can be repeated', async () => {
    const { handlers } = setup({ transits: [makeTransit(1)] })
    let hits = 0
    server.use(
      http.get(`${API}/trails/1/weather`, () => {
        hits++
        return apiError(500, 'INTERNAL_ERROR')
      }),
    )
    renderApp('/staze/1')
    await title()
    expect(await forecast().findByText('Prognoza nije učitana')).toBeTruthy()
    expect(region('Prelasci').getByText('Najbrži prelazak')).toBeTruthy()
    expect(region('Ruta po deonicama').getAllByRole('listitem')).toHaveLength(3)
    expect(hits).toBe(1)

    server.use(...handlers)
    await userEvent.click(forecast().getByRole('button', { name: 'Proveri ponovo' }))
    expect(await forecast().findByText('25,4 km')).toBeTruthy()
  })

  it('a slow forecast does not hold the page', async () => {
    setup()
    server.use(http.get(`${API}/trails/1/weather`, () => delay('infinite')))
    renderApp('/staze/1')
    await title()
    expect(await screen.findByText('Još nema komentara')).toBeTruthy()
    expect(screen.getByText('Učitavamo prognozu…')).toBeTruthy()
  })

  it('names severe weather in words', async () => {
    const [first, second, ...rest] = weather.live.daily!
    const daily = [{ ...first, wind_max_kmh: 85, precipitation_mm: 32, weather_code: 95 }, { ...second, wind_max_kmh: 70 }, ...rest]
    setup({ weather: { ...weather.live, daily } })
    renderApp('/staze/1')
    await title()
    // One note per kind, with every day it is expected on.
    expect(await forecast().findByText(/\(do 85 km\/h\) i .+ \(do 70 km\/h\)\./)).toBeTruthy()
    expect(forecast().getByText(/\(32 mm\)\./)).toBeTruthy()
    expect(forecast().getAllByText(/Prognoza za /)).toHaveLength(3)
  })
})

describe('prelasci i komentari', () => {
  it('shows empty states', async () => {
    setup()
    renderApp('/staze/1')
    await title()
    expect(await screen.findByText('Još niko nije zabeležio prelazak')).toBeTruthy()
    expect(await screen.findByText('Još nema komentara')).toBeTruthy()
    expect(screen.queryByText('Najbrži prelazak')).toBeNull()
  })

  it('shows the fastest crossing, also when it is on another page', async () => {
    const transits = [...Array.from({ length: 6 }, (_, i) => makeTransit(i + 1)), makeTransit(7, { duration_minutes: 306, date: '2026-06-06', weather: 'fog' })]
    setup({ transits })
    renderApp('/staze/1')
    await title()
    const section = region('Prelasci')
    const record = (await section.findByRole('heading', { name: 'Najbrži prelazak' })).parentElement!
    expect(record.textContent).toContain('5 h 6 min')
    expect(record.textContent).toContain('Petar Nikolić')
    expect(section.getByText(/7 prelazaka/)).toBeTruthy()

    const list = () => within(section.getByRole('group', { name: 'Zabeleženi prelasci' }))
    expect(list().queryByText('Magla')).toBeNull()
    await userEvent.click(section.getByRole('button', { name: /2/ }))
    expect(await list().findByText('Magla')).toBeTruthy()
    expect(list().getByText('Najbrži prelazak, trajanje')).toBeTruthy()
  })

  it('shows comments with author and an optional photograph, as plain text', async () => {
    setup({
      comments: [
        makeComment(1, { title: '<b>Vetar</b>', text: 'Prvi red\nDrugi red', image_url: 'https://slike.test/k.jpg' }),
        makeComment(2),
      ],
    })
    renderApp('/staze/1')
    await title()
    const first = within(await screen.findByRole('article', { name: '<b>Vetar</b>' }))
    expect(first.getByText('Petar Nikolić')).toBeTruthy()
    expect(first.getByRole('img').getAttribute('src')).toBe('https://slike.test/k.jpg')
    expect(within(screen.getByRole('article', { name: 'Komentar 2' })).queryByRole('img')).toBeNull()
  })

  it('one failed section leaves the other alone', async () => {
    setup({ transits: [makeTransit(1)] })
    server.use(http.get(`${API}/trails/1/comments`, () => apiError(501, 'NOT_IMPLEMENTED')))
    renderApp('/staze/1')
    await title()
    expect(await region('Ocene i komentari').findByText(/još nije dostupn/i)).toBeTruthy()
    expect(await region('Prelasci').findByText('Najbrži prelazak')).toBeTruthy()
  })
})

describe('omiljene i praćenje', () => {
  it('guests get links to the login page that return here, and no request is sent', async () => {
    const { requests } = setup()
    renderApp('/staze/1')
    await title()
    for (const name of ['Dodaj u omiljene', 'Prati stazu'])
      expect(screen.getByRole('link', { name }).getAttribute('href')).toBe('/prijava?next=%2Fstaze%2F1')
    expect(screen.queryByRole('button', { name: 'Prati stazu' })).toBeNull()
    expect(requests.every((r) => r.startsWith('GET'))).toBe(true)
  })

  it('switches each list on its own and reads the state back', async () => {
    signIn()
    const { world, count } = setup()
    renderApp('/staze/1')
    const favorite = await screen.findByRole('button', { name: 'Dodaj u omiljene' })
    expect(favorite.getAttribute('aria-pressed')).toBe('false')
    await userEvent.click(favorite)
    expect((await screen.findByRole('button', { name: 'U omiljenim' })).getAttribute('aria-pressed')).toBe('true')
    await waitFor(() => expect(world.trail.is_favorite).toBe(true))
    expect(world.trail.is_following).toBe(false)

    await userEvent.click(screen.getByRole('button', { name: 'Prati stazu' }))
    await waitFor(() => expect(world.trail.is_following).toBe(true))
    await userEvent.click(await screen.findByRole('button', { name: 'Pratite stazu' }))
    await waitFor(() => expect(count('DELETE /trails/1/follow')).toBe(1))
    expect(await screen.findByRole('button', { name: 'Prati stazu' })).toBeTruthy()
    expect(world.trail.is_favorite).toBe(true)
  })

  it('takes the change back and says so when the Engine refuses', async () => {
    signIn()
    setup()
    server.use(http.put(`${API}/trails/1/favorite`, () => apiError(403, 'FORBIDDEN')))
    renderApp('/staze/1')
    await userEvent.click(await screen.findByRole('button', { name: 'Dodaj u omiljene' }))
    expect(await screen.findByText('Omiljene nisu izmenjene. Nemate dozvolu za ovu radnju.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Dodaj u omiljene' }).getAttribute('aria-pressed')).toBe('false')
  })

  it('an expired session leads to the login page and back here', async () => {
    signIn()
    setup()
    server.use(http.put(`${API}/trails/1/follow`, () => apiError(401, 'UNAUTHORIZED')))
    const { location } = renderApp('/staze/1')
    await userEvent.click(await screen.findByRole('button', { name: 'Prati stazu' }))
    await waitFor(() => expect(location()).toBe('/prijava?next=%2Fstaze%2F1&sesija=istekla'))
  })

  it('a token revoked elsewhere: the page loads for a guest', async () => {
    tokenStorage.set(fakeJwt())
    setup()
    const revoked = () => apiError(401, 'UNAUTHORIZED')
    server.use(
      http.get(`${API}/auth/me`, revoked),
      http.get(`${API}/trails/1`, ({ request }) => (request.headers.has('Authorization') ? revoked() : undefined)),
    )
    renderApp('/staze/1')
    expect(await title()).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Prati stazu' })).toBeTruthy()
  })

  it('tells the author it is their trail (the controls are tested in authorTrails.test.tsx)', async () => {
    signIn()
    setup({ trail: makeTrailDetail({ can_edit: true, my_rating: null }) })
    renderApp('/staze/1')
    await title()
    expect(screen.getByText(/Vaša staza/)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Izmeni stazu' })).toBeTruthy()
  })
})
