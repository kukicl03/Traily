// Phase 3, /staze: the Engine is MSW; the real Engine was exercised with playwright-cli.
import { beforeEach, describe, expect, it } from 'vitest'
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { API, server } from '../test/server'
import { makeTrail, trailsHandlers } from '../test/trails'
import { trailPageHandlers } from '../test/trailDetail'
import { renderApp } from '../test/renderApp'

HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.open = true
}
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
  this.open = false
}

beforeEach(() => localStorage.clear())

function setup(path: string, data = Array.from({ length: 30 }, (_, i) => makeTrail(i + 1))) {
  const engine = trailsHandlers(data)
  server.use(...engine.handlers)
  return { ...renderApp(path), engine, user: userEvent.setup() }
}

const rows = () => screen.getAllByRole('article')
const bar = () => within(screen.getByRole('group', { name: 'Filteri' }))

describe('registar staza', () => {
  it('lists trails with links to their pages and the total', async () => {
    setup('/staze')
    await screen.findByText('30 staza')
    expect(rows()).toHaveLength(12)
    expect(screen.getByRole('link', { name: 'Staza 1' }).getAttribute('href')).toBe('/staze/1')
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Registar staza')
  })

  it('searches by name after a pause, with one request', async () => {
    const { engine, location } = setup('/staze')
    await screen.findByText('30 staza')
    const before = engine.requests.length
    // Synchronous keystrokes: the result does not depend on how fast the machine types.
    for (const value of ['s', 'staza', 'staza 12']) {
      fireEvent.change(screen.getByLabelText('Naziv staze'), { target: { value } })
    }
    await screen.findByText('1 staza')
    expect(engine.requests.length).toBe(before + 1)
    expect(engine.last().get('search')).toBe('staza 12')
    expect(location()).toBe('/staze?q=staza+12')
  })

  it('applies range, difficulty, type and order on the server and resets the page', async () => {
    const { engine, user, location } = setup('/staze?strana=2')
    await screen.findByText('30 staza')
    await bar().findByRole('option', { name: 'Rtanj' })
    await user.selectOptions(bar().getByLabelText('Planinski masiv'), 'Rtanj')
    await user.click(bar().getByRole('radio', { name: 'Srednja' }))
    await user.selectOptions(bar().getByLabelText('Tip staze'), 'Uspon na vrh')
    await user.selectOptions(screen.getByLabelText('Redosled'), 'Najnovije')
    await waitFor(() => expect(location()).toBe('/staze?masiv=8&tezina=medium&tip=summit&sort=newest'))
    await screen.findByText('10 staza')
    expect(Object.fromEntries(engine.last())).toEqual({
      mountain_range_id: '8',
      difficulty: 'medium',
      trail_type: 'summit',
      sort: 'newest',
      page: '1',
      per_page: '12',
    })
  })

  it('restores the state from the URL, and on Back and Forward', async () => {
    const { user, router, location } = setup('/staze?q=staza&tezina=medium')
    await screen.findByText('30 staza')
    expect((screen.getByLabelText('Naziv staze') as HTMLInputElement).value).toBe('staza')
    expect((bar().getByRole('radio', { name: 'Srednja' }) as HTMLInputElement).checked).toBe(true)
    await user.click(screen.getByRole('button', { name: /staza“, ukloni filter/ }))
    expect(location()).toBe('/staze?tezina=medium')
    await act(() => router.navigate(-1))
    expect(location()).toBe('/staze?q=staza&tezina=medium')
    expect((screen.getByLabelText('Naziv staze') as HTMLInputElement).value).toBe('staza')
    await act(() => router.navigate(1))
    expect((screen.getByLabelText('Naziv staze') as HTMLInputElement).value).toBe('')
  })

  it('pages on the server and keeps the page in the URL', async () => {
    const { engine, user, location } = setup('/staze?tezina=medium')
    await user.click(await screen.findByRole('button', { name: 'Strana 3' }))
    await screen.findByRole('link', { name: 'Staza 30' })
    expect(rows()).toHaveLength(6)
    expect(location()).toBe('/staze?tezina=medium&strana=3')
    expect(engine.last().get('page')).toBe('3')
  })

  it('filters length only over the complete set, never over one page', async () => {
    const { engine, location, user } = setup(
      '/staze',
      Array.from({ length: 230 }, (_, i) => makeTrail(i + 1)),
    )
    await screen.findByText('230 staza')
    await user.click(screen.getByRole('button', { name: 'Dužina, uspon i trajanje' }))
    const length = within(screen.getByRole('group', { name: 'Dužina' }))
    await user.type(length.getByLabelText('Od'), '215,5')
    await screen.findByText('15 staza') // 216–230, all beyond the first two pages of 100
    expect(location()).toBe('/staze?duzina_od=215.5')
    expect(engine.requests.slice(-3).map((q) => `${q.get('page')}/${q.get('per_page')}`).toSorted()).toEqual(['1/100', '2/100', '3/100'])
    expect(engine.requests.every((q) => !q.has('duzina_od') && !q.has('length'))).toBe(true)
    await user.click(screen.getByRole('button', { name: 'Strana 2' }))
    expect(rows()).toHaveLength(3)
  })

  it('asks for a narrower search when the set is too large to load', async () => {
    setup(
      '/staze?uspon_do=500',
      Array.from({ length: 501 }, (_, i) => makeTrail(i + 1)),
    )
    await screen.findByRole('heading', { name: 'Suzite izbor' })
    expect(screen.queryAllByRole('article')).toHaveLength(0)
  })

  it('explains an inverted limit and rejects text', async () => {
    const { user } = setup('/staze?duzina_od=10&duzina_do=5')
    expect((await screen.findByRole('alert')).textContent).toContain('ne može biti veće')
    const ascent = within(screen.getByRole('group', { name: 'Uspon' })).getByLabelText('Do')
    await user.type(ascent, 'puno')
    expect(screen.getByText('Unesite broj.')).toBeTruthy()
  })

  it('clears every filter but keeps the order', async () => {
    const { user, location } = setup('/staze?q=nepostojeca&masiv=1&duzina_od=3&sort=favorites')
    await screen.findByRole('heading', { name: 'Nema staza za izabrane filtere' })
    await user.click(screen.getAllByRole('button', { name: 'Poništi filtere' })[0])
    await screen.findByText('30 staza')
    expect(location()).toBe('/staze?sort=favorites')
  })

  it('shows its own message for an empty register and for a page past the end', async () => {
    const first = setup('/staze', [])
    await screen.findByRole('heading', { name: 'Još nema objavljenih staza' })
    first.unmount()
    const { user } = setup('/staze?strana=9')
    await screen.findByRole('heading', { name: 'Ova strana ne postoji' })
    await user.click(screen.getByRole('button', { name: 'Prikaži prvu stranu' }))
    await screen.findByRole('link', { name: 'Staza 1' })
  })

  it('reports a network failure and loads after "Pokušaj ponovo"', async () => {
    const { handlers } = trailsHandlers([makeTrail(1)])
    server.use(http.get(`${API}/trails`, () => HttpResponse.error()), handlers[0])
    renderApp('/staze')
    await screen.findByRole('heading', { name: 'Staze nisu učitane' })
    server.use(...handlers)
    await userEvent.setup().click(screen.getByRole('button', { name: 'Pokušaj ponovo' }))
    await screen.findByText('1 staza')
  })

  it('shows the neutral panel, not an error, for 501', async () => {
    const { handlers } = trailsHandlers([])
    const notReady = HttpResponse.json({ error: { code: 'NOT_IMPLEMENTED', message: 'x' } }, { status: 501 })
    server.use(http.get(`${API}/trails`, () => notReady), handlers[0])
    renderApp('/staze')
    await screen.findByRole('heading', { name: 'Funkcija još nije dostupna' })
    expect(screen.queryByRole('button', { name: 'Pokušaj ponovo' })).toBeNull()
  })

  it('replaces a missing or broken photograph with the topographic surface', async () => {
    setup('/staze', [makeTrail(1), makeTrail(2, { image_url: 'https://slike.test/nema.jpg' })])
    await screen.findByText('2 staze')
    const image = () => rows()[1].querySelector('img')
    expect(rows()[0].querySelector('img')).toBeNull()
    expect(image()?.getAttribute('src')).toBe('https://slike.test/nema.jpg')
    fireEvent.error(image()!)
    expect(image()).toBeNull()
    expect(rows()[1].querySelector('svg')).toBeTruthy()
  })

  it('opens the phone filters in a dialog that shows the count', async () => {
    const { user } = setup('/staze')
    await screen.findByText('30 staza')
    await user.click(screen.getByRole('button', { name: 'Filteri' }))
    const dialog = within(screen.getByRole('dialog', { name: 'Filteri' }))
    await user.click(dialog.getByRole('radio', { name: 'Laka' }))
    await dialog.findByRole('button', { name: 'Prikaži 0 staza' })
  })

  it('opens from "Pretraga" with the cursor in the search field', async () => {
    setup('/staze#pretraga')
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Naziv staze')))
  })

  it('leads to the trail page', async () => {
    const { user } = setup('/staze')
    server.use(...trailPageHandlers().handlers)
    await user.click(await screen.findByRole('link', { name: 'Staza 1' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Uspon na Midžor' })).toBeTruthy()
  })
})
