// Phase 6: favourites, following, journal, ratings, comments, profiles and the author role request.
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, delay, http } from 'msw'
import { queryKeys } from '../api/queryKeys'
import { tokenStorage } from '../auth/tokenStorage'
import { makeRoleRequest, me, memberApp, ownComment, ownTransit } from '../test/member'
import { fakeJwt, makeUser, renderApp } from '../test/renderApp'
import { API, server } from '../test/server'
import { apiError, makeComment, makeTrailDetail, makeTransit, trailPageHandlers } from '../test/trailDetail'
import { makeTrail } from '../test/trails'
import type { AuthorProfile, TrailListItem } from '../types/api'

const region = (name: string) => within(screen.getByRole('region', { name }))
const dialog = (name: string) => screen.findByRole('dialog', { name })
const button = (name: string | RegExp) => screen.findByRole('button', { name })

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  tokenStorage.clear()
})

describe('omiljene staze', () => {
  it('adds the trail at once and keeps the saved list in step', async () => {
    const app = memberApp()
    const { queryClient } = renderApp('/staze/1')
    const user = userEvent.setup()
    await user.click(await button('Dodaj u omiljene'))
    expect(await button('U omiljenim')).toBeTruthy()
    expect(app.count('PUT /trails/1/favorite')).toBe(1)
    await waitFor(() => expect(queryClient.isMutating()).toBe(0))
    expect(app.trailWorld.trail.is_favorite).toBe(true)
  })

  it('takes the change back on the page and in the list when the Engine refuses', async () => {
    memberApp({ favorites: [makeTrail(2)] })
    server.use(
      http.put(`${API}/trails/1/favorite`, async () => {
        await delay(30)
        return apiError(500, 'UNKNOWN')
      }),
    )
    const { queryClient } = renderApp('/staze/1')
    const ids = () => queryClient.getQueryData<TrailListItem[]>(queryKeys.me.favorites())?.map((t) => t.id)
    const add = await button('Dodaj u omiljene')
    queryClient.setQueryData(queryKeys.me.favorites(), [makeTrail(2)])
    await userEvent.setup().click(add)
    expect(ids()).toEqual([1, 2])
    expect((await screen.findByText(/Omiljene nisu izmenjene/)).textContent).not.toContain('raw server text')
    expect(await button('Dodaj u omiljene')).toBeTruthy()
    expect(ids()).toEqual([2])
  })

  it('lists, removes and puts back', async () => {
    const trails = [1, 2, 3, 4].map((id) => makeTrail(id))
    const app = memberApp({ favorites: trails })
    const calls: string[] = []
    server.use(
      http.delete(`${API}/trails/:id/favorite`, ({ params }) => {
        calls.push(`DELETE ${params.id}`)
        app.world.favorites = app.world.favorites.filter((t) => t.id !== Number(params.id))
        return new HttpResponse(null, { status: 204 })
      }),
      http.put(`${API}/trails/:id/favorite`, ({ params }) => {
        calls.push(`PUT ${params.id}`)
        app.world.favorites = [trails[Number(params.id) - 1], ...app.world.favorites]
        return new HttpResponse(null, { status: 204 })
      }),
    )
    renderApp('/omiljene')
    const user = userEvent.setup()
    expect(await screen.findByRole('heading', { name: '4 staze' })).toBeTruthy()
    // The state is said in words on every card, not only by the filled heart.
    expect(screen.getAllByText(/u vašim omiljenim/)).toHaveLength(4)

    await user.click(await button('Ukloni: Staza 2'))
    expect(await screen.findByText(/„Staza 2“ više nije u omiljenim/)).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Staza 2' })).toBeNull()
    await user.click(await button('Vrati'))
    expect(await screen.findByRole('link', { name: 'Staza 2' })).toBeTruthy()
    expect(calls).toEqual(['DELETE 2', 'PUT 2'])
  })

  it('invites to the register when empty, and offers a retry when the list fails', async () => {
    memberApp()
    const { unmount } = renderApp('/omiljene')
    expect(await screen.findByRole('heading', { name: 'Još nemate omiljenih staza' })).toBeTruthy()
    unmount()
    memberApp({ favorites: [makeTrail(3)] })
    let down = true
    server.use(
      http.get(`${API}/users/me/favorites`, () =>
        down ? HttpResponse.error() : HttpResponse.json({ items: [makeTrail(3)], page: 1, per_page: 100, total: 1 }),
      ),
    )
    renderApp('/omiljene')
    const retry = await button('Pokušaj ponovo')
    down = false
    await userEvent.setup().click(retry)
    expect(await screen.findByRole('link', { name: 'Staza 3' })).toBeTruthy()
  })

  it('loads every page of a long list', async () => {
    memberApp()
    const all = Array.from({ length: 130 }, (_, i) => makeTrail(i + 1))
    server.use(
      http.get(`${API}/users/me/favorites`, ({ request }) => {
        const page = Number(new URL(request.url).searchParams.get('page'))
        return HttpResponse.json({ items: all.slice((page - 1) * 100, page * 100), page, per_page: 100, total: 130 })
      }),
    )
    renderApp('/omiljene')
    expect(await screen.findByRole('heading', { name: '130 staza' })).toBeTruthy()
  })
})

describe('praćene staze', () => {
  it('follows apart from favourites', async () => {
    const app = memberApp()
    renderApp('/staze/1')
    await userEvent.setup().click(await button('Prati stazu'))
    expect(await button('Pratite stazu')).toBeTruthy()
    expect(await button('Dodaj u omiljene')).toBeTruthy()
    expect(app.count('PUT /trails/1/follow')).toBe(1)
    expect(app.count('PUT /trails/1/favorite')).toBe(0)
  })

  it('explains following and removes a trail', async () => {
    const app = memberApp({ followed: [makeTrail(1)] })
    renderApp('/pracene')
    expect(await screen.findByText('Nevreme na vrhu')).toBeTruthy()
    expect(screen.getByText('Novi prelasci')).toBeTruthy()
    const remove = await button('Prekini praćenje: Staza 1')
    app.world.followed = []
    await userEvent.setup().click(remove)
    expect(await screen.findByRole('heading', { name: 'Ne pratite nijednu stazu' })).toBeTruthy()
    expect(app.count('DELETE /trails/1/follow')).toBe(1)
  })
})

async function fillTransit(user: ReturnType<typeof userEvent.setup>, box: HTMLElement) {
  const form = within(box)
  fireEvent.change(await form.findByLabelText('Datum prelaska'), { target: { value: '2026-09-19' } })
  await user.type(form.getByLabelText('Sati'), '5')
  await user.type(form.getByLabelText('Minuti'), '30')
  await user.type(form.getByLabelText('Pređena distanca'), '14,5')
  await user.click(form.getByRole('radio', { name: 'Magla' }))
}

describe('dnevnik prelazaka', () => {
  it('records a crossing from the trail page with the exact API fields', async () => {
    const app = memberApp()
    renderApp('/staze/1')
    const user = userEvent.setup()
    await user.click((await screen.findAllByRole('button', { name: 'Zabeleži prelazak' }))[0])
    const box = await dialog('Zabeleži prelazak')
    await fillTransit(user, box)
    await user.click(within(box).getByRole('button', { name: 'Sačuvaj prelazak' }))
    expect(await screen.findByText('Prelazak je sačuvan.')).toBeTruthy()
    expect(app.sentTo('POST /trails/1/transits')).toEqual([
      { date: '2026-09-19', duration_minutes: 330, distance_km: 14.5, weather: 'fog', image_url: null },
    ])
    expect((await region('Prelasci').findAllByText('5 h 30 min')).length).toBeGreaterThan(0)
  })

  it('stops invalid values before they are sent', async () => {
    const app = memberApp()
    renderApp('/staze/1')
    const user = userEvent.setup()
    await user.click((await screen.findAllByRole('button', { name: 'Zabeleži prelazak' }))[0])
    const box = within(await dialog('Zabeleži prelazak'))
    const save = box.getByRole('button', { name: 'Sačuvaj prelazak' })
    await user.click(save)
    for (const text of ['Izaberite datum prelaska.', 'Unesite koliko je prelazak trajao.', 'Unesite pređenu distancu.', 'Izaberite kakvo je bilo vreme.'])
      expect(await box.findByText(text)).toBeTruthy()
    expect(document.activeElement).toBe(box.getByLabelText('Datum prelaska'))

    fireEvent.change(box.getByLabelText('Datum prelaska'), { target: { value: '2999-01-01' } })
    await user.type(box.getByLabelText('Sati'), '169')
    await user.type(box.getByLabelText('Minuti'), '75')
    await user.type(box.getByLabelText('Pređena distanca'), '0')
    await user.click(save)
    expect(await box.findByText('Datum prelaska ne može biti u budućnosti.')).toBeTruthy()
    expect(box.getByText('Minuti idu od 0 do 59.')).toBeTruthy()
    expect(box.getByText('Distanca mora biti veća od nule.')).toBeTruthy()
    await user.clear(box.getByLabelText('Minuti'))
    await user.click(save)
    expect(await box.findByText('Prelazak može trajati najviše 7 dana (168 sati).')).toBeTruthy()
    expect(app.sent).toEqual([])
  })

  it('sends one crossing however often the button is pressed, and maps the fields the Engine refuses', async () => {
    memberApp()
    let calls = 0
    server.use(
      http.post(`${API}/trails/1/transits`, async () => {
        calls += 1
        await delay(50)
        return HttpResponse.json(
          { error: { code: 'VALIDATION_ERROR', message: 'raw', fields: { duration_minutes: 'raw server text' } } },
          { status: 400 },
        )
      }),
    )
    renderApp('/staze/1')
    const user = userEvent.setup()
    await user.click((await screen.findAllByRole('button', { name: 'Zabeleži prelazak' }))[0])
    const box = await dialog('Zabeleži prelazak')
    await fillTransit(user, box)
    const save = within(box).getByRole('button', { name: 'Sačuvaj prelazak' })
    await user.dblClick(save)
    expect(await within(box).findByText('Proverite trajanje prelaska.')).toBeTruthy()
    expect(within(box).queryByText(/raw/)).toBeNull()
    expect(calls).toBe(1)
  })

  it('asks before throwing away what was typed', async () => {
    memberApp()
    renderApp('/staze/1')
    const user = userEvent.setup()
    await user.click((await screen.findAllByRole('button', { name: 'Zabeleži prelazak' }))[0])
    const box = await dialog('Zabeleži prelazak')
    await user.type(within(box).getByLabelText('Pređena distanca'), '9')
    await user.click(within(box).getByRole('button', { name: 'Odustani' }))
    const question = within(await dialog('Odbaciti unos?'))
    await user.click(question.getByRole('button', { name: 'Nastavi unos' }))
    expect((within(await dialog('Zabeleži prelazak')).getByLabelText('Pređena distanca') as HTMLInputElement).value).toBe('9')
  })

  it('shows the journal by month with complete totals, and edits and deletes', async () => {
    const app = memberApp({
      transits: [
        ownTransit(1, { date: '2026-09-19', duration_minutes: 390, distance_km: 14.5 }),
        ownTransit(2, { date: '2026-09-02', duration_minutes: 90, distance_km: 5 }),
        ownTransit(3, { date: '2026-07-05', duration_minutes: 120, distance_km: 8, weather: 'rain' }),
        makeTransit(4),
      ],
    })
    renderApp('/dnevnik')
    const user = userEvent.setup()
    expect(await screen.findByText('3 prelaska na 1 stazi, ukupno 27,5 km i 10 h.')).toBeTruthy()
    expect(region('septembar 2026.').getAllByRole('article')).toHaveLength(2)
    expect(region('jul 2026.').getByText('Kiša')).toBeTruthy()

    await user.click(await button('Izmeni prelazak staze Uspon na Midžor, 5. 7. 2026.'))
    const box = within(await dialog('Izmena prelaska'))
    const hours = box.getByLabelText('Sati') as HTMLInputElement
    expect(hours.value).toBe('2')
    await user.clear(hours)
    await user.type(hours, '3')
    await user.click(box.getByRole('button', { name: 'Sačuvaj izmene' }))
    expect(await screen.findByText('Izmene prelaska su sačuvane.')).toBeTruthy()
    expect(app.sentTo('PUT /transits/3')).toEqual([
      { date: '2026-07-05', duration_minutes: 180, distance_km: 8, weather: 'rain', image_url: null },
    ])
    expect(await screen.findByText(/ukupno 27,5 km i 11 h/)).toBeTruthy()

    await user.click(await button('Obriši prelazak staze Uspon na Midžor, 5. 7. 2026.'))
    await user.click(within(await dialog('Brisanje prelaska')).getByRole('button', { name: 'Obriši prelazak' }))
    expect(await screen.findByText('Prelazak je obrisan.')).toBeTruthy()
    await waitFor(() => expect(screen.queryByRole('region', { name: 'jul 2026.' })).toBeNull())
  })

  it('asks for the trail first when recording from the journal', async () => {
    const app = memberApp()
    server.use(
      http.get(`${API}/trails`, () => HttpResponse.json({ items: [makeTrailDetail()], page: 1, per_page: 6, total: 1 })),
    )
    renderApp('/dnevnik')
    const user = userEvent.setup()
    expect(await screen.findByRole('heading', { name: 'Dnevnik je još prazan' })).toBeTruthy()
    await user.click(await button('Zabeleži prelazak'))
    const box = await dialog('Zabeleži prelazak')
    await user.click(await within(box).findByRole('button', { name: /Uspon na Midžor/ }))
    await fillTransit(user, box)
    await user.click(within(box).getByRole('button', { name: 'Sačuvaj prelazak' }))
    expect(await screen.findByText('Prelazak je sačuvan.')).toBeTruthy()
    expect(app.sentTo('POST /trails/1/transits')).toHaveLength(1)
  })

  it('offers edit and delete only on own rows, and explains a 403', async () => {
    memberApp({ transits: [ownTransit(1), makeTransit(2)] })
    server.use(http.delete(`${API}/transits/1`, () => apiError(403, 'FORBIDDEN')))
    renderApp('/staze/1')
    const user = userEvent.setup()
    const remove = await screen.findAllByRole('button', { name: /^Obriši prelazak staze/ })
    expect(remove).toHaveLength(1)
    await user.click(remove[0])
    const box = within(await dialog('Brisanje prelaska'))
    await user.click(box.getByRole('button', { name: 'Obriši prelazak' }))
    expect(await box.findByText('Prelazak nije obrisan. Možete brisati samo svoje prelaske.')).toBeTruthy()
  })
})

describe('ocene', () => {
  it('rates with the keyboard, shows the new average and refreshes the lists', async () => {
    const app = memberApp()
    const { queryClient } = renderApp('/staze/1')
    const user = userEvent.setup()
    const stars = await screen.findAllByRole('radio', { name: /od 5$/ })
    expect(stars).toHaveLength(5)
    queryClient.setQueryData(queryKeys.trails.list({}), { items: [] })
    queryClient.setQueryData(queryKeys.authors.detail(5), {})
    await user.click(await button('Sačuvaj ocenu'))
    expect(await screen.findByText('Izaberite ocenu od 1 do 5.')).toBeTruthy()
    expect(app.sent).toEqual([])

    act(() => stars[3].focus())
    await user.keyboard(' ')
    await user.click(await button('Sačuvaj ocenu'))
    expect(await screen.findByText('Ocena je sačuvana.')).toBeTruthy()
    expect(app.sentTo('PUT /trails/1/rating')).toEqual([{ value: 4 }])
    expect(region('Ocene i komentari').getByText('4,5')).toBeTruthy()
    expect(queryClient.getQueryState(queryKeys.trails.list({}))?.isInvalidated).toBe(true)
    expect(queryClient.getQueryState(queryKeys.authors.detail(5))?.isInvalidated).toBe(true)
  })

  it('changes and removes an existing rating', async () => {
    const app = memberApp({ trail: makeTrailDetail({ my_rating: 3 }) })
    renderApp('/staze/1')
    const user = userEvent.setup()
    expect(((await screen.findByRole('radio', { name: '3 od 5' })) as HTMLInputElement).checked).toBe(true)
    expect(screen.queryByRole('button', { name: 'Sačuvaj ocenu' })).toBeNull()
    await user.click(screen.getByRole('radio', { name: '5 od 5' }))
    await user.click(await button('Sačuvaj ocenu'))
    await screen.findByText('Ocena je sačuvana.')
    await user.click(await button('Ukloni ocenu'))
    expect(await screen.findByText('Ocena je uklonjena.')).toBeTruthy()
    expect(app.sent.map(([line]) => line)).toEqual(['PUT /trails/1/rating', 'DELETE /trails/1/rating'])
  })

  it('is not offered to the author of the trail or to guests', async () => {
    memberApp({ user: makeUser({ id: 5, role: 'author' }) })
    const { unmount } = renderApp('/staze/1')
    expect(await screen.findByText('Sopstvenu stazu ne možete da ocenite.')).toBeTruthy()
    expect(screen.queryByRole('radio')).toBeNull()
    unmount()
    tokenStorage.clear()
    server.use(...trailPageHandlers().handlers)
    renderApp('/staze/1')
    const login = await screen.findByRole('link', { name: 'Prijavite se da ocenite' })
    expect(login.getAttribute('href')).toContain('/prijava?next=')
    expect(screen.queryByRole('button', { name: 'Zabeleži prelazak' })).toBeNull()
  })
})

describe('komentari', () => {
  it('validates, publishes and shows the comment', async () => {
    const app = memberApp()
    renderApp('/staze/1')
    const user = userEvent.setup()
    await user.click(await button('Ostavi komentar'))
    const form = within(await screen.findByRole('form', { name: 'Novi komentar' }))
    await user.click(form.getByRole('button', { name: 'Objavi komentar' }))
    expect(await form.findByText('Upišite naslov.')).toBeTruthy()
    expect(form.getByText('Upišite komentar.')).toBeTruthy()
    await user.type(form.getByLabelText('Naslov'), '  Vetar na grebenu ')
    await user.type(form.getByLabelText('Komentar'), 'Ponesite jaknu.')
    await user.click(form.getByRole('button', { name: 'Objavi komentar' }))
    expect(await screen.findByText('Komentar je objavljen.')).toBeTruthy()
    expect(app.sentTo('POST /trails/1/comments')).toEqual([{ title: 'Vetar na grebenu', text: 'Ponesite jaknu.', image_url: null }])
    expect(await screen.findByRole('article', { name: 'Vetar na grebenu' })).toBeTruthy()
    expect(screen.queryByRole('form', { name: 'Novi komentar' })).toBeNull()
  })

  it('does not blur the field when a button of the form is pressed, so an error cannot move the button away', async () => {
    memberApp()
    renderApp('/staze/1')
    const user = userEvent.setup()
    await user.click(await button('Ostavi komentar'))
    const form = within(await screen.findByRole('form', { name: 'Novi komentar' }))
    await waitFor(() => expect(document.activeElement).toBe(form.getByLabelText('Naslov')))
    await user.pointer({ keys: '[MouseLeft>]', target: form.getByRole('button', { name: 'Odustani' }) })
    expect(document.activeElement).toBe(form.getByLabelText('Naslov'))
    expect(form.queryByText('Upišite naslov.')).toBeNull()
    await user.pointer({ keys: '[/MouseLeft]' })
    expect(screen.queryByRole('form', { name: 'Novi komentar' })).toBeNull()
  })

  it('deletes only own comments, after a question', async () => {
    const app = memberApp({ comments: [ownComment(1, { title: 'Moj' }), makeComment(2, { title: 'Tuđi' })] })
    renderApp('/staze/1')
    const user = userEvent.setup()
    await user.click(await button('Obriši komentar „Moj“'))
    expect(screen.queryByRole('button', { name: 'Obriši komentar „Tuđi“' })).toBeNull()
    await user.click(within(await dialog('Brisanje komentara')).getByRole('button', { name: 'Obriši komentar' }))
    expect(await screen.findByText('Komentar je obrisan.')).toBeTruthy()
    expect(app.sentTo('DELETE /comments/1')).toHaveLength(1)
    await waitFor(() => expect(screen.queryByRole('article', { name: 'Moj' })).toBeNull())
  })

  it('keeps the text when the server is unreachable, and brings it back after the session ran out', async () => {
    memberApp()
    server.use(http.post(`${API}/trails/1/comments`, () => HttpResponse.error()))
    const { location } = renderApp('/staze/1')
    const user = userEvent.setup()
    await user.click(await button('Ostavi komentar'))
    const form = within(await screen.findByRole('form', { name: 'Novi komentar' }))
    await user.type(form.getByLabelText('Naslov'), 'Naslov')
    await user.type(form.getByLabelText('Komentar'), 'Dugo pisan tekst')
    const send = form.getByRole('button', { name: 'Objavi komentar' })
    await user.click(send)
    expect(await form.findByText(/Komentar nije objavljen\. Server nije dostupan/)).toBeTruthy()
    expect((form.getByLabelText('Komentar') as HTMLTextAreaElement).value).toBe('Dugo pisan tekst')

    server.use(
      http.post(`${API}/trails/1/comments`, () => apiError(401, 'UNAUTHORIZED')),
      http.post(`${API}/auth/login`, () => HttpResponse.json({ access_token: fakeJwt(), user: me })),
    )
    await user.click(form.getByRole('button', { name: 'Objavi komentar' }))
    await waitFor(() => expect(location()).toBe('/prijava?next=%2Fstaze%2F1&sesija=istekla'))
    await user.type(await screen.findByLabelText('Email'), 'ana@primer.rs')
    await user.type(screen.getByLabelText('Lozinka'), 'lozinka1')
    await user.click(await button('Prijavi se'))
    expect(await screen.findByText(/Vratili smo unos/)).toBeTruthy()
    expect((screen.getByLabelText('Komentar') as HTMLTextAreaElement).value).toBe('Dugo pisan tekst')
  })

  it('refuses a wrong file and says when the photo storage is down', async () => {
    memberApp()
    let uploads = 0
    server.use(
      http.post(`${API}/uploads/images`, () => {
        uploads += 1
        return apiError(503, 'SERVICE_UNAVAILABLE')
      }),
    )
    URL.createObjectURL = vi.fn(() => 'blob:x')
    URL.revokeObjectURL = vi.fn()
    // jsdom cannot send a File inside FormData (see authorTrails.test.tsx).
    const realFetch = globalThis.fetch
    const spy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation((url, init) => realFetch(url, init?.body instanceof FormData ? { ...init, body: undefined } : init))
    renderApp('/staze/1')
    const user = userEvent.setup({ applyAccept: false })
    await user.click(await button('Ostavi komentar'))
    const form = within(await screen.findByRole('form', { name: 'Novi komentar' }))
    const input = form.getByLabelText('Fotografija')
    await user.upload(input, new File(['x'], 'a.gif', { type: 'image/gif' }))
    expect(await form.findByText('Izaberite sliku u formatu JPG, PNG ili WebP.')).toBeTruthy()
    expect(uploads).toBe(0)
    await user.upload(input, new File(['x'], 'a.png', { type: 'image/png' }))
    expect(await form.findByText(/Čuvanje fotografija trenutno nije dostupno/)).toBeTruthy()
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:x')
    spy.mockRestore()
  })
})

describe('lični profil', () => {
  it('saves the whole profile and updates the navigation', async () => {
    const app = memberApp()
    renderApp('/profil')
    const user = userEvent.setup()
    const name = await screen.findByLabelText('Ime')
    await user.clear(name)
    await user.type(name, 'Milica')
    await user.click(await button('Sačuvaj izmene'))
    expect(await screen.findByText('Izmene su sačuvane.')).toBeTruthy()
    const { id: _id, role: _role, created_at: _created, ...rest } = me
    expect(app.sentTo('PUT /users/me')).toEqual([{ ...rest, first_name: 'Milica' }])
    expect(await button('Nalog: Milica Petrović')).toBeTruthy()
    expect(screen.getByRole('heading', { level: 1, name: 'Milica Petrović' })).toBeTruthy()
  })

  it('puts a taken address on the email field and keeps the old name in the header', async () => {
    memberApp()
    server.use(http.put(`${API}/users/me`, () => apiError(409, 'CONFLICT')))
    renderApp('/profil')
    const user = userEvent.setup()
    const email = await screen.findByLabelText('Email')
    await user.clear(email)
    await user.type(email, 'zauzeta@primer.rs')
    await user.click(await button('Sačuvaj izmene'))
    expect(await screen.findByText('Ovu adresu već koristi drugi nalog.')).toBeTruthy()
    expect(document.activeElement).toBe(email)
    expect(await button('Nalog: Ana Petrović')).toBeTruthy()
  })

  it('checks the fields on the client, first error first', async () => {
    const app = memberApp()
    renderApp('/profil')
    const user = userEvent.setup()
    await user.clear(await screen.findByLabelText('Prezime'))
    await user.clear(screen.getByLabelText('Email'))
    await user.click(await button('Sačuvaj izmene'))
    expect(await screen.findByText('Unesite prezime.')).toBeTruthy()
    expect(screen.getByText('Unesite email adresu.')).toBeTruthy()
    expect(document.activeElement).toBe(screen.getByLabelText('Prezime'))
    expect(app.sent).toEqual([])
  })
})

const profile = (overrides: Partial<AuthorProfile> = {}): AuthorProfile => ({
  author: { id: 5, first_name: 'Marko', last_name: 'Ilić', profile_image_url: null, country: 'Srbija' },
  joined_at: '2026-01-05T10:00:00+00:00',
  trails_count: 2,
  average_rating: 4.4,
  highest_peak: { trail_id: 12, trail_name: 'Uspon na Midžor', highest_point_m: 2169 },
  trails: [makeTrail(2), makeTrail(3)],
  ...overrides,
})

describe('javni profil autora', () => {
  it('shows the figures and every trail to a guest', async () => {
    server.use(http.get(`${API}/authors/5`, () => HttpResponse.json(profile())))
    renderApp('/autori/5')
    expect(await screen.findByRole('heading', { level: 1, name: 'Marko Ilić' })).toBeTruthy()
    expect(screen.getByText('2.169')).toBeTruthy()
    expect(screen.getByText('4,4')).toBeTruthy()
    expect(screen.getByText(/na Traily-ju od 5\. 1\. 2026\./)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Uspon na Midžor' }).getAttribute('href')).toBe('/staze/12')
    expect(screen.getAllByRole('article').length).toBe(3) // the profile and two trails
  })

  it('stays complete without statistics or trails', async () => {
    server.use(
      http.get(`${API}/authors/5`, () =>
        HttpResponse.json(profile({ trails: [], trails_count: 0, average_rating: null, highest_peak: null })),
      ),
    )
    renderApp('/autori/5')
    expect(await screen.findByText('Još nema zabeleženih prelazaka.')).toBeTruthy()
    expect(screen.getByText('Još nema ocena')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Još nema objavljenih staza' })).toBeTruthy()
  })

  it('says when there is no such profile', async () => {
    server.use(http.get(`${API}/authors/9`, () => apiError(404, 'NOT_FOUND')))
    renderApp('/autori/9')
    expect(await screen.findByRole('heading', { name: 'Ovaj profil ne postoji' })).toBeTruthy()
  })
})

describe('postani autor', () => {
  it('asks for confirmation, sends one request and then waits', async () => {
    const app = memberApp()
    renderApp('/postani-autor')
    const user = userEvent.setup()
    await user.click(await button('Postani autor'))
    const box = within(await dialog('Slanje zahteva'))
    expect(app.sent).toEqual([])
    await user.dblClick(box.getByRole('button', { name: 'Pošalji zahtev' }))
    expect(await screen.findByRole('heading', { name: 'Zahtev čeka odluku' })).toBeTruthy()
    expect(app.sentTo('POST /role-requests')).toHaveLength(1)
    expect(screen.queryByRole('button', { name: 'Postani autor' })).toBeNull()
  })

  it('shows the reason of a refusal and allows a new request', async () => {
    memberApp({ roleRequests: [makeRoleRequest('rejected', { rejection_reason: 'Dopunite dnevnik prelazaka.' })] })
    renderApp('/postani-autor')
    expect(await screen.findByRole('heading', { name: 'Zahtev je odbijen' })).toBeTruthy()
    expect(screen.getByText('Dopunite dnevnik prelazaka.')).toBeTruthy()
    expect(await button('Pošalji novi zahtev')).toBeTruthy()
  })

  it('shows the pending request when another tab sent it first', async () => {
    const app = memberApp()
    renderApp('/postani-autor')
    const user = userEvent.setup()
    await user.click(await button('Postani autor'))
    app.world.roleRequests = [makeRoleRequest('pending')]
    await user.click(within(await dialog('Slanje zahteva')).getByRole('button', { name: 'Pošalji zahtev' }))
    expect(await screen.findByRole('heading', { name: 'Zahtev čeka odluku' })).toBeTruthy()
  })

  it('reads the role again after an approval; it never changes it on its own', async () => {
    const app = memberApp({ roleRequests: [makeRoleRequest('approved')] })
    let asked = 0
    server.use(
      http.get(`${API}/auth/me`, () => {
        asked += 1
        return HttpResponse.json(asked === 1 ? me : { ...me, role: 'author' })
      }),
    )
    renderApp('/postani-autor')
    expect(await screen.findByRole('heading', { name: 'Već možete da objavljujete staze' })).toBeTruthy()
    expect(asked).toBe(2)
    expect(app.sent).toEqual([])
  })

  it('is honest about a 501', async () => {
    memberApp()
    server.use(http.get(`${API}/role-requests/me`, () => apiError(501, 'NOT_IMPLEMENTED')))
    renderApp('/postani-autor')
    expect(await screen.findByRole('heading', { name: 'Funkcija još nije dostupna' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Postani autor' })).toBeNull()
  })
})

describe('nalog i sesija', () => {
  const links = async () => {
    await userEvent.setup().click(await button(/^Nalog:/))
    return within(screen.getByRole('banner'))
      .getAllByRole('link')
      .filter((a) => !a.closest('[aria-label="Glavna navigacija"]'))
      .map((a) => a.textContent)
      .filter((t) => ['Moj profil', 'Moji prelasci', 'Omiljene staze', 'Praćene staze', 'Moje staze', 'Postani autor', 'Administracija'].includes(t ?? ''))
  }

  it('offers the pages of each role', async () => {
    memberApp()
    const { unmount } = renderApp('/pracene')
    expect(await links()).toEqual(['Moj profil', 'Moji prelasci', 'Omiljene staze', 'Praćene staze', 'Postani autor'])
    unmount()
    memberApp({ user: makeUser({ role: 'author' }) })
    renderApp('/pracene')
    expect(await links()).toEqual(['Moj profil', 'Moji prelasci', 'Omiljene staze', 'Praćene staze', 'Moje staze'])
  })

  it('leads members to their journal and guests to what the journal is', async () => {
    const last = () => within(screen.getByRole('navigation', { name: 'Glavna navigacija' })).getAllByRole('link').at(-1)!
    const { unmount } = renderApp('/prijava')
    await screen.findByLabelText('Lozinka')
    expect([last().textContent, last().getAttribute('href')]).toEqual(['Prelasci', '/#prelasci'])
    unmount()
    memberApp()
    renderApp('/dnevnik')
    await button(/^Nalog:/)
    expect([last().textContent, last().getAttribute('href')]).toEqual(['Moji prelasci', '/dnevnik'])
    expect(last().getAttribute('aria-current')).toBe('page')
  })

  it('offers a hiker the author role where a trail cannot be published', async () => {
    memberApp()
    renderApp('/staze/nova')
    await screen.findByRole('heading', { name: 'Nemate pristup ovoj stranici' })
    expect(within(screen.getByRole('main')).getByRole('link', { name: 'Postani autor' }).getAttribute('href')).toBe('/postani-autor')
  })

  it('changes the footer links with the session', async () => {
    const { unmount } = renderApp('/prijava')
    const footer = async (column = 'Nalog') =>
      within(within(await screen.findByRole('contentinfo')).getByRole('navigation', { name: column })).getAllByRole('link').map((a) => a.textContent)
    await screen.findByLabelText('Lozinka')
    expect(await footer()).toEqual(['Prijava', 'Registracija'])
    unmount()
    memberApp()
    renderApp('/pracene')
    await button(/^Nalog:/)
    expect(await footer()).toEqual(['Moj profil', 'Obaveštenja'])
    expect(await footer('Za planinare')).toEqual(['Moji prelasci', 'Omiljene staze', 'Praćene staze'])
  })

  it.each(['/profil', '/dnevnik', '/omiljene', '/pracene', '/postani-autor'])('sends a guest from %s to the login page', async (path) => {
    const { location } = renderApp(path)
    await waitFor(() => expect(location()).toBe(`/prijava?next=${encodeURIComponent(path)}`))
  })

  it('does not write a late answer into the next user’s cache', async () => {
    memberApp({ favorites: [makeTrail(2)] })
    server.use(
      http.put(`${API}/trails/1/favorite`, async () => {
        await delay(60)
        return apiError(500, 'UNKNOWN')
      }),
    )
    const { queryClient } = renderApp('/staze/1')
    await userEvent.setup().click(await button('Dodaj u omiljene'))
    // Another account signs in while the request is on its way.
    const theirs = [makeTrail(7), makeTrail(8)]
    act(() => {
      queryClient.clear()
      tokenStorage.set(fakeJwt(3600, 2))
      queryClient.setQueryData(queryKeys.me.all, makeUser({ id: 2, first_name: 'Petar' }))
      queryClient.setQueryData(queryKeys.me.favorites(), theirs)
    })
    const writes = vi.fn()
    const stop = queryClient.getQueryCache().subscribe((e) => {
      if (e.type === 'updated' && e.action.type === 'success' && e.action.manual) writes()
    })
    await delay(120)
    stop()
    expect(writes).not.toHaveBeenCalled()
  })

  it('forgets private lists after logout', async () => {
    memberApp({ favorites: [makeTrail(2)] })
    server.use(http.post(`${API}/auth/logout`, () => new HttpResponse(null, { status: 204 })), http.get(`${API}/trails*`, () => apiError(500, 'X')))
    const { queryClient } = renderApp('/omiljene')
    const user = userEvent.setup()
    await screen.findByRole('link', { name: 'Staza 2' })
    await user.click(await button(/^Nalog:/))
    await user.click(await button('Odjavi se'))
    await waitFor(() => expect(queryClient.getQueryData(queryKeys.me.favorites())).toBeUndefined())
    expect(queryClient.getQueryData(queryKeys.me.all)).toBeUndefined()
  })
})
