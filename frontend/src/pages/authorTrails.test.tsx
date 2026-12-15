import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, delay, http } from 'msw'
import { queryKeys } from '../api/queryKeys'
import { tokenStorage } from '../auth/tokenStorage'
import { authorHandlers } from '../test/authorTrails'
import { fakeJwt, makeUser, renderApp } from '../test/renderApp'
import { API, server } from '../test/server'
import { apiError, makeTrailDetail } from '../test/trailDetail'

const own = (overrides = {}) => makeTrailDetail({ can_edit: true, ...overrides })

function setup(path: string, ...args: Parameters<typeof authorHandlers>) {
  tokenStorage.set(fakeJwt(3600, 5))
  const engine = authorHandlers(...args)
  server.use(...engine.handlers)
  return { engine, user: userEvent.setup(), ...renderApp(path) }
}

const heading = (name: string) => screen.findByRole('heading', { level: 1, name })
const type = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
const publish = () => within(screen.getByRole('form')).getByRole('button', { name: /Objavi stazu|Objavljujemo/ })
const save = () => screen.getByRole('button', { name: /Sačuvaj izmene|Čuvamo/ })
const step = (n: number) => screen.getByRole<HTMLTextAreaElement>('textbox', { name: `Deonica ${n}` })

async function fillNewTrail() {
  await screen.findByRole('option', { name: 'Rtanj' })
  type('Naziv staze', ' Uspon na Šiljak ')
  type('Planinski masiv', '8')
  type('Dužina', '7,5')
  type('Ukupan uspon', '1.050')
  type('Sati', '4')
  type(/^Minuti/, '30')
  type('Nadmorska visina najviše tačke', '1565')
  type('Geografska širina', '43,776')
  type('Geografska dužina', '21,893')
  type('Od (osoba)', '2')
  type('Do (osoba)', '8')
  type('Potrebna oprema', 'Cipele i voda')
  fireEvent.change(step(1), { target: { value: 'Od Rtnja do sedla' } })
  for (const name of ['Uspon na vrh', 'Zahtevna', 'Jesen', 'Jutro']) fireEvent.click(screen.getByRole('radio', { name }))
  fireEvent.click(screen.getByRole('checkbox', { name: 'Markirana' }))
}

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  tokenStorage.clear()
})

describe('pristup', () => {
  it.each(['/staze/nova', '/staze/1/izmena', '/moje-staze'])('turns a hiker away from %s without calling the Engine', async (path) => {
    const { engine } = setup(path, [own()], makeUser({ role: 'hiker' }))
    expect(await heading('Nemate pristup ovoj stranici')).toBeTruthy()
    expect(engine.requests).toEqual([])
  })

  it('sends a visitor to log in and remembers the page', async () => {
    server.use(...authorHandlers().handlers)
    const { location } = renderApp('/moje-staze')
    await waitFor(() => expect(location()).toBe('/prijava?next=%2Fmoje-staze'))
  })

  it("does not open the form for somebody else's trail", async () => {
    setup('/staze/1/izmena', [makeTrailDetail({ can_edit: false })])
    expect(await heading('Ovu stazu ne možete da menjate')).toBeTruthy()
    expect(screen.queryByRole('form')).toBeNull()
  })

  it('shows the owner controls only where the Engine says can_edit', async () => {
    const { router } = setup('/staze/1', [own(), makeTrailDetail({ id: 2, name: 'Tuđa staza', can_edit: false })])
    await heading('Uspon na Midžor')
    expect(screen.getByRole('link', { name: 'Izmeni stazu' }).getAttribute('href')).toBe('/staze/1/izmena')
    expect(screen.getByRole('button', { name: 'Obriši stazu' })).toBeTruthy()
    await act(() => router.navigate('/staze/2'))
    await heading('Tuđa staza')
    expect(screen.queryByRole('link', { name: 'Izmeni stazu' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Obriši stazu' })).toBeNull()
  })

  it.each(['abc', '0', '999'])('answers /staze/%s/izmena with "ne postoji"', async (id) => {
    setup(`/staze/${id}/izmena`)
    expect(await heading('Ova staza ne postoji')).toBeTruthy()
  })
})

describe('nova staza', () => {
  it('does not write a late answer into the next user’s cache', async () => {
    const { user, queryClient } = setup('/staze/nova')
    await heading('Nova staza')
    server.use(
      http.post(`${API}/trails`, async () => {
        await delay(60)
        return HttpResponse.json(own({ id: 100 }), { status: 201 })
      }),
    )
    await fillNewTrail()
    await user.click(publish())
    act(() => {
      queryClient.clear()
      tokenStorage.set(fakeJwt(3600, 2))
      queryClient.setQueryData(queryKeys.me.all, makeUser({ id: 2 }))
    })
    const writes = vi.fn()
    const stop = queryClient.getQueryCache().subscribe((e) => {
      if (e.type === 'updated' && e.action.type === 'success' && e.action.manual) writes(e.query.queryKey)
    })
    await delay(150)
    stop()
    expect(writes).not.toHaveBeenCalled()
  })

  it('sends the contract exactly, opens the new trail and refreshes the lists', async () => {
    const { engine, user, location, queryClient } = setup('/staze/nova')
    await heading('Nova staza')
    const lists = [queryKeys.trails.list({ page: 1 }), ['trails', 'popular', 5], [...queryKeys.authors.all, 'top']]
    for (const key of lists) queryClient.setQueryData(key, { items: [] })
    await fillNewTrail()
    await user.click(publish())

    await heading('Uspon na Šiljak')
    expect(location()).toBe('/staze/100')
    expect(screen.getByText('Staza je objavljena.')).toBeTruthy()
    expect(engine.bodies).toEqual([
      {
        name: 'Uspon na Šiljak',
        mountain_range_id: 8,
        trail_type: 'summit',
        difficulty: 'hard',
        length_km: 7.5,
        total_ascent_m: 1050,
        highest_point_m: 1565,
        peak_latitude: 43.776,
        peak_longitude: 21.893,
        recommended_season: 'autumn',
        recommended_start_time: 'morning',
        estimated_duration_min: 270,
        group_size_min: 2,
        group_size_max: 8,
        equipment: 'Cipele i voda',
        steps: ['Od Rtnja do sedla'],
        image_url: null,
        tags: { is_marked: true, has_water_source: false, has_mountain_hut: false, kid_friendly: false, pets_allowed: false },
      },
    ])
    for (const key of lists) expect(queryClient.getQueryState(key)?.isInvalidated).toBe(true)
  })

  it('names every missing field, focuses the first and sends nothing', async () => {
    const { engine, user } = setup('/staze/nova')
    await heading('Nova staza')
    expect(screen.getByText('Još 16 polja za unos')).toBeTruthy()
    await user.click(publish())
    const name = screen.getByLabelText('Naziv staze')
    await waitFor(() => expect(document.activeElement).toBe(name))
    expect(name.getAttribute('aria-invalid')).toBe('true')
    expect(document.getElementById(name.getAttribute('aria-describedby')!.split(' ').pop()!)?.textContent).toBe('Unesite naziv staze.')
    for (const text of ['Izaberite planinski masiv.', 'Izaberite težinu.', 'Unesite ukupan uspon.', 'Opišite deonicu ili je uklonite.'])
      expect(screen.getByText(text)).toBeTruthy()
    expect(engine.count('POST')).toBe(0)
  })

  it('refuses coordinates off the globe and text in number fields', async () => {
    const { engine, user } = setup('/staze/nova')
    await heading('Nova staza')
    await fillNewTrail()
    type('Geografska širina', '95')
    type('Dužina', 'dugačka')
    await user.click(publish())
    expect(await screen.findByText('Geografska širina ide od −90 do 90.')).toBeTruthy()
    expect(screen.getByText('Unesite broj kilometara, npr. 14,5.')).toBeTruthy()
    expect(document.activeElement).toBe(screen.getByLabelText('Dužina'))
    expect(engine.count('POST')).toBe(0)
  })

  it('fills both coordinates from one pasted pair', async () => {
    const { user } = setup('/staze/nova')
    await heading('Nova staza')
    await user.click(screen.getByLabelText('Geografska širina'))
    await user.paste('43.3958, 22.6772')
    expect(screen.getByLabelText<HTMLInputElement>('Geografska širina').value).toBe('43,3958')
    expect(screen.getByLabelText<HTMLInputElement>('Geografska dužina').value).toBe('22,6772')
  })

  it('adds, moves and removes segments, keeping the focus and at least one segment', async () => {
    const { user } = setup('/staze/nova')
    await heading('Nova staza')
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Ukloni deonicu 1' }).disabled).toBe(true)
    await user.type(step(1), 'Prva')
    for (const text of ['Druga', 'Treća']) {
      await user.click(screen.getByRole('button', { name: 'Dodaj deonicu' }))
      await waitFor(() => expect((document.activeElement as HTMLTextAreaElement).value).toBe(''))
      await user.keyboard(text)
    }
    const order = () => [1, 2, 3].map((n) => step(n).value)
    expect(order()).toEqual(['Prva', 'Druga', 'Treća'])

    await user.click(screen.getByRole('button', { name: 'Pomeri deonicu 3 naviše' }))
    expect(order()).toEqual(['Prva', 'Treća', 'Druga'])
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Pomeri deonicu 2 naviše' }))
    expect(screen.getByText('Deonica je sada na mestu 2 od 3.')).toBeTruthy()
    await user.keyboard('{Enter}')
    expect(order()).toEqual(['Treća', 'Prva', 'Druga'])
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Pomeri deonicu 1 naniže' }))

    await user.click(screen.getByRole('button', { name: 'Ukloni deonicu 2' }))
    expect([step(1).value, step(2).value]).toEqual(['Treća', 'Druga'])
    expect(document.activeElement).toBe(step(2))
  })

  it('creates one trail however many times the button is pressed', async () => {
    const { engine, user } = setup('/staze/nova')
    server.use(
      http.post(`${API}/trails`, async () => {
        await delay(80)
        return undefined // falls through to the recording handler
      }),
    )
    await heading('Nova staza')
    await fillNewTrail()
    await user.dblClick(publish())
    fireEvent.submit(screen.getByRole('form'))
    await heading('Uspon na Šiljak')
    expect(engine.count('POST /trails')).toBe(1)
  })

  it.each([
    ['501', () => apiError(501, 'NOT_IMPLEMENTED'), /nije dostupn/],
    ['403', () => apiError(403, 'FORBIDDEN'), /Samo autori mogu/],
    ['mreža', () => HttpResponse.error(), /server/i],
    ['500', () => apiError(500, 'INTERNAL_ERROR'), /./],
  ])('keeps the input after a failure: %s', async (_, answer, message) => {
    const { user, location } = setup('/staze/nova')
    server.use(http.post(`${API}/trails`, answer))
    await heading('Nova staza')
    await fillNewTrail()
    await user.click(publish())
    const alert = await within(screen.getByRole('form')).findByRole('alert')
    expect(alert.textContent).toMatch(message)
    expect(alert.textContent).not.toContain('raw server text')
    expect(location()).toBe('/staze/nova')
    expect(screen.getByLabelText<HTMLInputElement>('Dužina').value).toBe('7,5')
    await waitFor(() => expect((publish() as HTMLButtonElement).disabled).toBe(false))
  })

  it("puts the Engine's field errors next to the fields, in Serbian", async () => {
    const { user } = setup('/staze/nova')
    server.use(
      http.post(`${API}/trails`, () =>
        HttpResponse.json(
          { error: { code: 'VALIDATION_ERROR', message: 'x', fields: { group_size_max: 'must be >= min', estimated_duration_min: 'bad' } } },
          { status: 400 },
        ),
      ),
    )
    await heading('Nova staza')
    await fillNewTrail()
    await user.click(publish())
    expect(await screen.findByText('Proverite trajanje.')).toBeTruthy()
    expect(screen.getByText('Mora biti bar koliko i najmanja grupa.')).toBeTruthy()
    expect(screen.queryByText('must be >= min')).toBeNull()
    expect(document.activeElement).toBe(screen.getByLabelText('Sati'))
  })
})

describe('vođenje kroz formu', () => {
  const sectionLink = (name: RegExp) => within(screen.getByRole('navigation', { name: 'Odeljci obrasca' })).getByRole('link', { name })
  const review = () => within(screen.getByRole('region', { name: 'Pregled' }))

  it('marks a section finished only when everything in it is valid', async () => {
    setup('/staze/nova')
    await heading('Nova staza')
    expect(sectionLink(/Osnovne informacije/).textContent).toContain('još 4')
    expect(sectionLink(/Fotografija i oznake/).textContent).toContain('opciono')
    await fillNewTrail()
    await waitFor(() => expect(sectionLink(/Osnovne informacije/).textContent).toContain('popunjeno'))
    expect(sectionLink(/Fotografija i oznake/).textContent).toContain('popunjeno')
    expect(sectionLink(/Pregled/).textContent).toContain('sve je spremno')

    type('Geografska širina', '95')
    await waitFor(() => expect(sectionLink(/Najviša tačka/).textContent).toContain('proverite unos'))
    expect(sectionLink(/Pregled/).textContent).not.toContain('sve je spremno')
    expect(screen.getByText('1 polje treba ispraviti')).toBeTruthy()
  })

  it.each([
    ['Masiv nije izabran: Planinski masiv', () => screen.getByLabelText('Planinski masiv')],
    ['Naziv nije unet: Naziv staze', () => screen.getByLabelText('Naziv staze')],
    ['Težina nije izabrana: Težina', () => screen.getByRole('radio', { name: 'Laka' })],
    ['Nije uneto: Procenjeno trajanje', () => screen.getByLabelText('Sati')],
    ['Nije uneto: Geografska dužina', () => screen.getByLabelText('Geografska dužina')],
    ['Nije uneto: Najmanja grupa', () => screen.getByLabelText('Od (osoba)')],
    ['Nije uneto: Potrebna oprema', () => screen.getByLabelText('Potrebna oprema')],
    ['Nije uneto: Deonice', () => step(1)],
  ])('leads from the preview to the field: %s', async (name, field) => {
    const { user } = setup('/staze/nova')
    await heading('Nova staza')
    await user.click(review().getByRole('button', { name }))
    expect(document.activeElement).toBe(field())
  })

  it('leads from the bar to the next open field and reads the missing ones out after a refused attempt', async () => {
    const { user } = setup('/staze/nova')
    await heading('Nova staza')
    await fillNewTrail()
    type('Sati', '')
    type(/^Minuti/, '')
    type('Do (osoba)', '1')
    await user.click(await screen.findByRole('button', { name: /Idi na: Procenjeno trajanje/ }))
    expect(document.activeElement).toBe(screen.getByLabelText('Sati'))
    await user.click(publish())
    expect(
      await screen.findByText('Staza nije objavljena. Još 1 polje za unos, 1 za ispravku: Procenjeno trajanje, Najveća grupa.'),
    ).toBeTruthy()
  })

  it('previews everything that was entered, and calls a wrong value wrong, not missing', async () => {
    const { user } = setup('/staze/nova')
    await heading('Nova staza')
    await fillNewTrail()
    await user.click(screen.getByRole('checkbox', { name: 'Dozvoljeni ljubimci' }))
    await user.click(screen.getByRole('button', { name: 'Dodaj deonicu' }))
    await user.type(step(2), 'Od sedla do vrha')
    const facts = () =>
      Object.fromEntries(review().getAllByRole('term').map((dt) => [dt.textContent, dt.nextElementSibling?.textContent]))
    await waitFor(() =>
      expect(facts()).toEqual({
        Dužina: '7,5 km',
        'Ukupan uspon': '+1.050 m',
        'Najviša tačka': '1.565 m nadmorske visine',
        'Procenjeno trajanje': '4 h 30 min',
        'Geografska širina': '43,7760° severno',
        'Geografska dužina': '21,8930° istočno',
        'Preporučena sezona': 'Jesen',
        'Vreme polaska': 'Jutro',
        'Veličina grupe': '2–8 osoba',
        'Potrebna oprema': 'Cipele i voda',
        'Ruta po deonicama': '1.Od Rtnja do sedla2.Od sedla do vrha',
        'Na stazi':
          'MarkiranaIzvor vode: nije navedenoPlaninarski dom: nije navedenoPogodno za decu: nije navedenoDozvoljeni ljubimci',
      }),
    )
    expect(review().getByText('Uspon na Šiljak')).toBeTruthy()
    expect(review().getByText('Rtanj, uspon na vrh')).toBeTruthy()
    expect(review().getByText('Zahtevna')).toBeTruthy()

    type('Geografska širina', '95')
    expect(await review().findByRole('button', { name: 'Proverite unos: Geografska širina' })).toBeTruthy()
  })
})

describe('nesačuvane izmene', () => {
  it('asks before leaving, and leaves only when told to', async () => {
    const { user, location } = setup('/staze/nova')
    await heading('Nova staza')
    await user.type(screen.getByLabelText('Naziv staze'), 'Nova')
    await user.click(screen.getByRole('link', { name: 'Odustani' }))
    expect(await screen.findByRole('heading', { name: 'Napuštate obrazac?' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Nastavi unos' }))
    expect(location()).toBe('/staze/nova')
    expect(screen.getByLabelText<HTMLInputElement>('Naziv staze').value).toBe('Nova')

    await user.click(screen.getByRole('link', { name: 'Odustani' }))
    await user.click(await screen.findByRole('button', { name: 'Napusti bez čuvanja' }))
    await heading('Moje staze')
    expect(sessionStorage.length).toBe(0)
  })

  it('does not ask when nothing was typed, and warns the browser when something was', async () => {
    const { user } = setup('/staze/nova')
    await heading('Nova staza')
    const reload = () => {
      const event = new Event('beforeunload', { cancelable: true })
      window.dispatchEvent(event)
      return event.defaultPrevented
    }
    expect(reload()).toBe(false)
    await user.type(screen.getByLabelText('Naziv staze'), 'N')
    expect(reload()).toBe(true)
    await user.clear(screen.getByLabelText('Naziv staze'))
    expect(reload()).toBe(false)
    await user.click(screen.getByRole('link', { name: 'Odustani' }))
    await heading('Moje staze')
  })

  it('gives the input back after the session ran out in the middle of the form', async () => {
    const first = setup('/staze/nova')
    await heading('Nova staza')
    await fillNewTrail()
    server.use(http.post(`${API}/trails`, () => apiError(401, 'UNAUTHORIZED')))
    await first.user.click(publish())
    await waitFor(() => expect(first.location()).toContain('/prijava?next=%2Fstaze%2Fnova'))
    expect(Object.keys(sessionStorage).filter((k) => k.startsWith('traily:nacrt-staze:5:'))).toHaveLength(1)
    first.unmount()

    const { user } = setup('/staze/nova')
    expect(await screen.findByText(/Vratili smo unos/)).toBeTruthy()
    expect(screen.getByLabelText<HTMLInputElement>('Ukupan uspon').value).toBe('1.050')
    await user.click(screen.getByRole('button', { name: 'Odbaci unos' }))
    expect(screen.getByLabelText<HTMLInputElement>('Ukupan uspon').value).toBe('')
    expect(sessionStorage.length).toBe(0)
  })
})

describe('fotografija', () => {
  let sent: string[] = []
  const photo = (name: string, mime: string, bytes = 10) => new File([new Uint8Array(bytes)], name, { type: mime })
  const choose = (file: File) =>
    fireEvent.change(screen.getByLabelText('Fotografija staze', { selector: 'input' }), { target: { files: [file] } })
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:pregled')
    URL.revokeObjectURL = vi.fn()
    sent = []
    // Vitest cannot turn a jsdom File inside FormData into a request, so the file is read here and
    // the request goes on without a body. The real multipart request is checked in a browser.
    const realFetch = globalThis.fetch
    vi.spyOn(globalThis, 'fetch').mockImplementation((url, init) => {
      if (!(init?.body instanceof FormData)) return realFetch(url, init)
      sent.push((init.body.get('file') as File).name)
      return realFetch(url, { ...init, body: undefined })
    })
  })
  afterEach(() => vi.restoreAllMocks())

  it.each([
    ['pogrešan tip', photo('staza.gif', 'image/gif'), /JPG, PNG ili WebP/],
    ['prevelika', photo('staza.jpg', 'image/jpeg', 5 * 1024 * 1024 + 1), /veća od 5 MB/],
  ])('refuses before sending: %s', async (_, file, message) => {
    setup('/staze/nova')
    await heading('Nova staza')
    choose(file)
    expect(await screen.findByText(message, { selector: 'p[role=alert]' })).toBeTruthy()
    expect(sent).toEqual([])
  })

  it('says honestly that upload does not exist yet and publishes without a photograph', async () => {
    const { engine, user } = setup('/staze/nova')
    await heading('Nova staza')
    await fillNewTrail()
    choose(photo('a.jpg', 'image/jpeg'))
    expect(await screen.findByText('Otpremanje fotografija još nije dostupno.')).toBeTruthy()
    expect(screen.queryByAltText('Izabrana fotografija')).toBeNull()
    await user.click(publish())
    await heading('Uspon na Šiljak')
    expect(engine.bodies[0].image_url).toBeNull()
  })

  it('previews, uploads, and sends the returned address; waits while uploading', async () => {
    const { engine, user } = setup('/staze/nova')
    let finish = () => {}
    const done = new Promise<void>((resolve) => (finish = resolve))
    server.use(
      http.post(`${API}/uploads/images`, async () => {
        await done
        return HttpResponse.json({ url: 'https://slike.test/nova.jpg' }, { status: 201 })
      }),
    )
    await heading('Nova staza')
    await fillNewTrail()
    choose(photo('a.webp', 'image/webp'))
    expect(await screen.findByText('Otpremamo „a.webp“…')).toBeTruthy()
    expect(screen.getByAltText('Izabrana fotografija').getAttribute('src')).toBe('blob:pregled')
    await user.click(publish())
    expect(await screen.findByText(/Sačekajte da se fotografija otpremi/)).toBeTruthy()
    expect(engine.count('POST /trails')).toBe(0)

    finish()
    await waitFor(() => expect(screen.getByAltText('Fotografija staze').getAttribute('src')).toBe('https://slike.test/nova.jpg'))
    await user.click(publish())
    await heading('Uspon na Šiljak')
    expect(sent).toEqual(['a.webp'])
    expect(engine.bodies[0].image_url).toBe('https://slike.test/nova.jpg')
  })
})

describe('izmena staze', () => {
  it('starts from the saved trail, sends the whole of it and asks for the forecast of the new summit', async () => {
    const { engine, user, queryClient } = setup('/staze/1/izmena', [own()])
    await heading('Izmena staze')
    expect(screen.getByLabelText<HTMLInputElement>('Dužina').value).toBe('14,5')
    expect(screen.getByRole<HTMLInputElement>('radio', { name: 'Srednja' }).checked).toBe(true)
    expect([1, 2, 3].map((n) => step(n).value)).toEqual(['Babin zub', 'Greben', 'Midžor'])
    queryClient.setQueryData(queryKeys.trails.weather(1), { status: 'unavailable', fetched_at: null, current: null, daily: null })

    type('Geografska širina', '43,4')
    await user.click(save())
    await heading('Uspon na Midžor')
    expect(screen.getByText('Izmene su sačuvane.')).toBeTruthy()
    expect(engine.bodies).toHaveLength(1)
    expect(engine.bodies[0]).toMatchObject({ peak_latitude: 43.4, peak_longitude: 22.678, image_url: 'https://slike.test/midzor.jpg' })
    await waitFor(() => expect(queryClient.getQueryData(queryKeys.trails.weather(1))).toMatchObject({ status: 'live' }))
  })

  it.each([
    ['403', () => apiError(403, 'FORBIDDEN'), 'Samo autor staze može da je menja.'],
    ['404', () => apiError(404, 'NOT_FOUND'), 'Ova staza više ne postoji, pa izmene nisu sačuvane.'],
  ])('explains a refused change: %s', async (_, answer, message) => {
    const { user } = setup('/staze/1/izmena', [own()])
    server.use(http.put(`${API}/trails/1`, answer))
    await heading('Izmena staze')
    type('Naziv staze', 'Drugi naziv')
    await user.click(save())
    expect(await screen.findByText(message)).toBeTruthy()
    expect(screen.getByLabelText<HTMLInputElement>('Naziv staze').value).toBe('Drugi naziv')
  })
})

describe('brisanje', () => {
  it('asks first, then deletes, returns to my trails and never asks for the deleted trail again', async () => {
    const { engine, user, location } = setup('/staze/1', [own()])
    await heading('Uspon na Midžor')
    await user.click(screen.getByRole('button', { name: 'Obriši stazu' }))
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Odustani' }))
    expect(engine.count('DELETE')).toBe(0)

    await user.click(screen.getByRole('button', { name: 'Obriši stazu' }))
    const loads = engine.count('GET /trails/1')
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Obriši stazu' }))
    await heading('Moje staze')
    expect(location()).toBe('/moje-staze')
    expect(screen.getByText('Staza „Uspon na Midžor“ je obrisana.')).toBeTruthy()
    expect(await screen.findByText('Objavite prvu stazu')).toBeTruthy()
    expect(engine.count('DELETE /trails/1')).toBe(1)
    expect(engine.count('GET /trails/1')).toBe(loads)
  })

  it('stays open with the reason when deleting fails', async () => {
    const { user, location } = setup('/staze/1', [own()])
    server.use(http.delete(`${API}/trails/1`, () => apiError(403, 'FORBIDDEN')))
    await heading('Uspon na Midžor')
    await user.click(screen.getByRole('button', { name: 'Obriši stazu' }))
    const dialog = within(await screen.findByRole('dialog'))
    await user.click(dialog.getByRole('button', { name: 'Obriši stazu' }))
    expect((await dialog.findByRole('alert')).textContent).toMatch(/^Staza nije obrisana\./)
    expect(location()).toBe('/staze/1')
  })
})

describe('moje staze', () => {
  const many = Array.from({ length: 12 }, (_, i) => own({ id: i + 1, name: `Moja staza ${i + 1}` }))
  const foreign = own({ id: 50, name: 'Tuđa', author: { id: 9, first_name: 'A', last_name: 'B', profile_image_url: null } })

  it("lists only the author's trails, newest first, with edit and delete", async () => {
    const { engine, user, location } = setup('/moje-staze', [...many, foreign])
    expect(await screen.findByText('12 staza')).toBeTruthy()
    expect(screen.queryByText('Tuđa')).toBeNull()
    expect(engine.requests[0]).toMatch(/author_id=5/)
    expect(engine.requests[0]).toMatch(/sort=newest/)
    expect(screen.getByRole('link', { name: 'Izmeni stazu Moja staza 1' }).getAttribute('href')).toBe('/staze/1/izmena')

    await user.click(screen.getByRole('button', { name: /sledeća/i }))
    expect(await screen.findByText('Moja staza 11')).toBeTruthy()
    expect(location()).toBe('/moje-staze?strana=2')
  })

  it('deletes from the list and updates it in place', async () => {
    const { user } = setup('/moje-staze', many.slice(0, 2))
    await user.click(await screen.findByRole('button', { name: 'Obriši stazu Moja staza 1' }))
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Obriši stazu' }))
    expect(await screen.findByText('1 staza')).toBeTruthy()
    expect(screen.getByText('Staza „Moja staza 1“ je obrisana.')).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Moja staza 1' })).toBeNull()
  })

  it('searches through the Engine and explains an empty answer', async () => {
    const { user, location } = setup('/moje-staze', many)
    await screen.findByText('12 staza')
    await user.type(screen.getByLabelText('Naziv staze'), 'nema')
    expect(await screen.findByText('Nema takve staze')).toBeTruthy()
    expect(location()).toBe('/moje-staze?q=nema')
    await user.click(screen.getByRole('button', { name: 'Poništi pretragu' }))
    expect(await screen.findByText('12 staza')).toBeTruthy()
  })

  it('invites an author without trails to publish the first one', async () => {
    setup('/moje-staze', [foreign])
    expect(await screen.findByText('Objavite prvu stazu')).toBeTruthy()
    expect(screen.queryByLabelText('Redosled')).toBeNull()
  })
})
