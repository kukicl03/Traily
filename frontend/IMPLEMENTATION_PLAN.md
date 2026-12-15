# Traily frontend: arhitektura i plan implementacije

**Status:** odobreno 2026-12-15. Implementacija nije počela; sledeći korak je Faza 1 (§13).

## Kontekst

Vizuelni prototip (jedna strana, mock podaci u `src/prototype/`) i dizajn sistem Outdoor Editorial
su odobreni i commitovani (`e8171a8`, grana `feature/nemanja-frontend`, čista i usklađena sa origin).
Sledi prava aplikacija: ruter, API klijent, autentifikacija, sve funkcije iz SPEC-a, real-time i
administracija, bez promene odobrenog dizajna i bez izmena backenda. Ovaj plan definiše arhitekturu,
pokrivenost specifikacije, blokere na backendu i redosled faza.

Izvori istine (ne ponavljam ih ovde): `docs/SPEC.md`, `docs/API.md`, `docs/MODEL.md`,
`frontend/DESIGN.md`, `frontend/CLAUDE.md`.

---

## 1. Stanje backenda (provereno u `backend/app/api/*.py`, `sockets/`, `workers/`)

| Oblast | Stanje |
|---|---|
| auth (register/login/logout/me), `/users/me` (+password), trails CRUD/list/detail, `/mountain-ranges`, rating, favorite, comments, `/authors/{id}`, transits (CRUD, record), follow, `/users/me/{favorites,followed,transits}`, weather | **radi** |
| `POST /uploads/images` | 501 |
| `POST /role-requests`, `GET /role-requests/me` | 501 |
| `GET /trails/popular`, `GET /authors/top` | 501 |
| `GET /notifications`, `POST /notifications/{id}/read`, `POST /notifications/read-all` | 501 |
| sve `/admin/*` (users, role-requests, approve/reject, stats, reports) | 501 |
| Socket.IO connect (JWT u `auth.token`, sobe `user:<id>` i `admins`) | **radi** |
| event `notification` / `new_transit` (iz `transit_service` preko `notification_service`) | **radi** |
| event `notification` / `storm_warning` | `workers/storm_worker.py` je stub (8 linija) |
| event `notification` / `role_decision`, `role_request:created/updated` | zavise od 501 ruta |

Ostale činjenice bitne za klijent:
- Uloga **nije u JWT-u**; backend je čita iz baze (`utils/auth.py`). Posle `role_decision` dovoljno je
  ponovo učitati `/auth/me`, bez nove prijave. Admin prolazi svaku `role_required` proveru.
- Token važi 60 min (`JWT_ACCESS_TOKEN_EXPIRES_MIN`), nema refresh tokena.
- `POST /auth/register` vraća `User`, ali ne i token.
- Login: `401 INVALID_CREDENTIALS` + `error.remaining_attempts`; `423 ACCOUNT_LOCKED` + `error.retry_after_seconds`.
- Upload: najviše 5 MB (`MAX_CONTENT_LENGTH`), jpg/png/webp, polje `file`.
- CORS dozvoljava samo `CLIENT_URL` (podrazumevano port 5173).

### Blokeri i strategija (bez izmena backenda, bez izmišljanja ugovora)

| Nedostaje | Uticaj na UI | Strategija |
|---|---|---|
| `/uploads/images` | slike staza, komentara, prelazaka i profila | `ImagePicker` je gotov i proverava tip i veličinu na klijentu. Na 501 prikazuje stanje „Otpremanje slika još nije dostupno”, a forma se šalje bez `image_url` (polje je opciono). Bez fotografije se prikazuje `TopoSurface`. |
| `/trails/popular`, `/authors/top` | sekcija „Popularne” na početnoj, top autori | Panel „Funkcija još nije dostupna” po pravilu iz CLAUDE.md. **Za odobrenje:** privremeni prikaz `GET /trails?sort=rating&per_page=5`, jasno označen kao zamena, a ne Redis lista. |
| `/notifications*` | lista obaveštenja, brojač nepročitanih | Real-time `notification` eventi rade i odmah se upisuju u keš. Lista na 501 prikazuje „Istorija obaveštenja još nije dostupna” i real-time stavke iz trenutne sesije. Bedž broji samo njih. |
| `/role-requests*` | zahtev za ulogu autora na profilu | Gotov UI, na 501 neutralni panel. |
| `/admin/*` | ceo admin deo | Gotov UI, svaka sekcija pojedinačno prikazuje 501 panel. Admin rute se testiraju na pravom backendu kad bude gotov. |
| storm worker | upozorenja o nevremenu | Gotov UI za `storm_warning` (toast + lista). Verifikacija tek kad worker proradi. |

**Mock podaci** ostaju samo u testovima (MSW handleri u `src/test/`). `src/prototype/` i
`public/prototype/photos/` se brišu u fazi 3. U produkcijskom kodu nema lažnih podataka. Izuzetak
su zamene koje su eksplicitno označene i odobrene (gore).

**Rupe u ugovoru** (prijavljujem, ne zaobilazim): nema rute za broj nepročitanih bez liste; nema
izmene komentara (ni SPEC je ne traži); nema rute za jedan prelazak (izmena koristi podatke iz liste).

---

## 2. Stack i zavisnosti

Već instalirano i ostaje: React 19.3, TS 7, Vite 8, Tailwind 4.3, lucide-react, fontsource, oxlint.

| Dodaje se | Zašto | Napomena |
|---|---|---|
| `react-router` (v7, data/„declarative” mod) | rute, zaštita ruta, lazy stranice, URL filteri | verzija i API preko Context7 pre instalacije |
| `@tanstack/react-query` (v5) | server state | + `@tanstack/react-query-devtools` samo u dev |
| `react-hook-form`, `zod`, `@hookform/resolvers` | forme i validacija (MODEL.md limiti) | Zod šeme se dele između formi i parsiranja query parametara |
| `socket.io-client` 4.x | real-time | prema API.md §8 |
| `sonner` | toastovi **samo** za real-time događaje (DESIGN §11) | stilizovan tokenima (`unstyled` + klase) |
| dev: `vitest`, `@testing-library/react`, `@testing-library/user-event`, `jsdom`, `msw` | automatski testovi | MSW samo u testovima |

**Ne dodaje se:** Axios (dovoljan je `fetch` wrapper: JSON, `FormData` i `blob` za PDF), Radix,
Headless UI ni Zustand. Za dijalog se koristi nativni `<dialog>` sa `showModal()`, koji sam drži
fokus i zatvara se na Esc. Malo lokalnog UI stanja ostaje u komponentama, a autentifikacija ide
kroz React context.

---

## 3. Struktura foldera

```
src/
  main.tsx                     # providers (QueryClient, Auth, Socket, Router, Toaster)
  app/
    router.tsx                 # definicija ruta, lazy stranice
    queryClient.ts             # podrazumevane opcije, globalni onError (401)
    layouts/RootLayout.tsx     # SiteHeader + <Outlet> + SiteFooter + MobileTabBar + skip link
    layouts/AdminLayout.tsx    # bočni meni (DESIGN §10 Admin)
    guards.tsx                 # RequireAuth, RequireRole, RedirectIfAuthed
  config/env.ts                # VITE_API_URL (validacija na startu), API_ORIGIN za socket
  api/
    client.ts                  # apiFetch: base URL, Bearer, JSON/FormData/blob, ApiError
    errors.ts                  # ApiError {status, code, fields, extra}, isNotImplemented()
    pagination.ts              # Paginated<T>
  auth/
    tokenStorage.ts            # localStorage + dekodiranje exp (bez verifikacije)
    AuthProvider.tsx           # user (iz ['me']), login/logout, timer isteka
    useAuth.ts, permissions.ts # can.createTrail(user), can.editTrail(detail) ...
  realtime/
    SocketProvider.tsx         # jedan socket po tokenu
    useSocketEvent.ts          # pretplata sa cleanup-om
    notificationSync.ts        # event → keš + toast, dedup po id
  features/
    auth/      (LoginForm, RegisterForm, schemas.ts, api.ts)
    trails/    (api.ts, queries.ts, TrailFilters, TrailRegister, TrailForm, schemas.ts)
    trail-detail/ (TrailHeader, RouteSteps, RatingControl, FavoriteToggle, FollowToggle)
    transits/  (api.ts, queries.ts, TransitForm, TransitList, RecordCallout, JournalRow)
    comments/  (api.ts, queries.ts, CommentList, CommentForm)
    weather/   (api.ts, queries.ts, TrailWeather → koristi postojeći WeatherPanel)
    profile/   (ProfileForm, PasswordForm, RoleRequestPanel)
    authors/   (api.ts, queries.ts, AuthorHeader)
    uploads/   (api.ts, ImagePicker, useImageUpload)
    notifications/ (api.ts, queries.ts, NotificationList, NotificationItem)
    admin/     (api.ts, queries.ts, StatsRow, UsersTable, RoleRequestsTable, RejectDialog, ReportPanel)
  pages/                       # tanke rute: sklapaju feature komponente, jedna h1
  components/
    ui/ layout/ trail/ weather/   # postojeće, bez vizuelnih promena
    feedback/  # Skeleton, EmptyState, ErrorState, NotAvailable, SuccessStatus, QueryBoundary
    ui/Dialog.tsx, ui/Pagination.tsx, ui/Tabs.tsx (novo, dokumentuje se u DESIGN §10)
  i18n/
    labels.ts                  # postojeće + role, gender, notification type, storm_kind, status
    errors.ts                  # code → poruka; (field, server poruka) → srpska poruka; fallback
  lib/ format.ts, contours.ts, cn.ts
  types/api.ts                 # proširiti: User, RoleRequest, Comment, Notification, AuthorProfile, Paginated, Stats, Report
  test/ setup.ts, server.ts (MSW), fixtures/, render.tsx
```

Pravilo slojeva: `pages → features → (components, api, auth, realtime) → lib/types`. Feature ne
uvozi drugi feature, osim preko javnog `index.ts` (npr. `uploads`).

---

## 4. Rute

| Putanja | Stranica | Pristup | Glavni API |
|---|---|---|---|
| `/` | Početna (odobreni izgled, pravi podaci) | svi | `/trails?sort=…`, `/trails/popular`*, `/mountain-ranges` |
| `/staze` | Registar staza, filteri u URL-u | svi | `GET /trails` (search, mountain_range_id, difficulty, trail_type, author_id, sort, page) |
| `/staze/:id` | Detalj staze | svi (akcije: prijavljeni) | `/trails/{id}`, `/transits`, `/comments`, `/weather`, rating/favorite/follow |
| `/staze/nova` | Nova staza | author, admin | `POST /trails`, `/mountain-ranges`, upload* |
| `/staze/:id/izmena` | Izmena staze | `can_edit === true` | `PUT /trails/{id}` |
| `/autori/:id` | Profil autora | svi | `/authors/{id}` |
| `/prijava`, `/registracija` | Auth | samo neprijavljeni | `/auth/login`, `/auth/register` |
| `/profil` | Moj profil: podaci, lozinka, slika, zahtev za autora, moje staze (author) | prijavljeni | `/users/me`, `/users/me/password`, `/role-requests*`, `/trails?author_id=` |
| `/dnevnik` | Dnevnik prelazaka | prijavljeni | `/users/me/transits`, `PUT/DELETE /transits/{id}` |
| `/omiljene`, `/pracene` | Omiljene / praćene staze | prijavljeni | `/users/me/favorites`, `/users/me/followed` |
| `/obavestenja` | Obaveštenja | prijavljeni | `/notifications*` |
| `/admin` | Pregled (statistika + PDF izveštaj) | admin | `/admin/stats`*, `/admin/reports*` |
| `/admin/korisnici` | Korisnici | admin | `/admin/users`*, `DELETE /admin/users/{id}`* |
| `/admin/zahtevi` | Zahtevi za ulogu autora | admin | `/admin/role-requests`*, approve/reject* |
| `*` | 404 | svi | |

`*` = trenutno 501. Sve stranice su `lazy()` (vercel: bundle splitting). Admin chunk se učitava
samo za admina.

---

## 5. Stanje: tri odvojena sloja

| Sloj | Gde | Primeri |
|---|---|---|
| Server state | TanStack Query | staze, detalj, prelasci, komentari, prognoza, `me`, obaveštenja, admin |
| Auth state | `AuthProvider` (token u `tokenStorage`, korisnik = query `['me']`) | token, `user`, `status: 'anonymous' \| 'loading' \| 'authenticated'` |
| Lokalni UI | `useState` u komponenti ili URL | otvoren dijalog, mobilni meni, filteri i strana (URL `searchParams`), korak forme |

Filteri registra žive u URL-u (`useSearchParams`, parsiranje kroz Zod), što rešava i postojeći
„filters not in URL” problem.

### Query ključevi (fabrika po feature-u, `queryOptions`)

```
['me']                                  staleTime 5 min
['mountain-ranges']                     staleTime Infinity
['trails','list',params]                30 s, placeholderData: keepPrevious
['trails','popular',limit]              60 s
['trails','detail',id]                  30 s
['trails',id,'transits',page]           30 s
['trails',id,'comments',page]           30 s
['trails',id,'weather']                 5 min, retry 0, bez refetchOnWindowFocus
['authors','top'] / ['authors',id]      60 s
['me','favorites'|'followed'|'transits'|'role-requests', page]
['notifications',{unread}]
['admin','stats'] ['admin','users',params] ['admin','role-requests',status] ['admin','report',id]
```

**Odnos prema Redis-u:** klijentski keš služi samo za deduplikaciju zahteva, trenutno vraćanje na
prethodni ekran i optimistične izmene. Kratki `staleTime` znači da su Redis keš i njegova
invalidacija na backendu (popularne staze, top autori, prognoza) i dalje izvor istine. Klijent
nikad ne čuva prognozu duže od backend TTL-a i ne pravi sopstveni fallback, nego prikazuje
`status` koji backend vrati.

### Invalidacija posle mutacija

| Mutacija | Keš |
|---|---|
| rating PUT/DELETE | `setQueryData(detail)` iz odgovora; invalidate `trails/list`, `popular`, `authors` |
| favorite | optimistično `is_favorite` / `favorites_count` uz rollback; invalidate `me/favorites`, `list`, `popular` |
| follow | optimistično `is_following` / `followers_count`; invalidate `me/followed` |
| transit create/update/delete | invalidate `trails/{id}/transits`, `me/transits`, `authors` (najviši vrh) |
| comment create/delete | invalidate `trails/{id}/comments` |
| trail create | invalidate `list`, `popular`, `authors`; navigacija na detalj |
| trail update | `setQueryData(detail)`; invalidate `list`, `popular`; ako su se promenile koordinate, invalidate `weather` |
| trail delete | remove `detail`; invalidate `list`, `popular`, `authors`, `me/*` |
| profile update | `setQueryData(['me'])` |
| logout / istek | `queryClient.clear()`, socket disconnect |

---

## 6. Autentifikacija i JWT

1. Login → `{access_token, user}`: token ide u `localStorage` (preživi reload, nema refresh tokena),
   a `user` u `['me']`.
2. Pri pokretanju: ako postoji token čiji `exp` nije prošao, poziva se `GET /auth/me`. Na 401 se token briše.
3. `apiFetch` dodaje Bearer. Globalni 401 `UNAUTHORIZED` (ne `INVALID_CREDENTIALS`) briše token
   i keš i vodi na `/prijava?next=<putanja>` sa porukom „Sesija je istekla. Prijavite se ponovo.”
4. Tajmer na `exp` radi isti „istekla sesija” tok proaktivno.
5. Logout: `POST /auth/logout` (backend stavlja token na crnu listu), pa čišćenje lokalno i u slučaju greške.
6. Register: posle `201` automatski login istim podacima (koristi postojeći endpoint), pa preusmeravanje na `next` ili `/`.
7. Blokada: `423` prikazuje warning traku sa odbrojavanjem (`retry_after_seconds`) i onemogućava
   dugme. `401` sa `remaining_attempts` prikazuje „Preostalo pokušaja: N” ispod lozinke.
8. Socket se ponovo povezuje kad se token promeni (login, logout, istek).

**Dozvole** (`auth/permissions.ts`, samo UX; backend ostaje autoritet):
- `createTrail`: role ∈ {author, admin};
- `editTrail` / `deleteTrail`: `detail.can_edit`;
- `rate`: prijavljen i nije autor staze;
- `editTransit` / `deleteComment`: `item.user.id === me.id`;
- `requestAuthor`: role === hiker.

`403` iz API-ja se uvek prikazuje kao poruka. Na zaštićenim rutama `RequireRole` preusmerava ili
prikazuje stranicu „Nemate pristup”.

---

## 7. Forme i validacija

- Zod šeme po feature-u, sa limitima iz MODEL.md:
  - lozinka: najmanje 8 znakova, slovo i cifra;
  - transit: datum nije u budućnosti, trajanje > 0 i ≤ 10080, distanca > 0;
  - rating: 1–5;
  - staza: svi obavezni brojevi i koordinate u opsegu;
  - koraci: najmanje 1;
  - `group_size_min ≤ max`.
- RHF + postojeći `TextField` / `SelectField` / `ChoiceGroup` / `Checkbox`: `aria-invalid`,
  `aria-describedby`, fokus na prvu grešku (`setFocus`).
- Serverski `VALIDATION_ERROR.fields` se mapira u `setError` po polju, preko `i18n/errors.ts`
  (srpska poruka po polju, nikad sirov tekst).
- Trajanje se unosi kao sati + minuti i šalje kao `duration_minutes` / `estimated_duration_min`.
- Koraci staze: lista sa dodavanjem, brisanjem i pomeranjem (dugmad gore/dole, pristupačno sa tastature).

---

## 8. Socket.IO i obaveštenja

- `SocketProvider`: `io(API_ORIGIN, { auth: { token }, autoConnect: true })` samo kada je korisnik
  prijavljen. Jedan socket po tokenu; promena tokena prekida stari i otvara novi.
- `connect_error` sa porukom `unauthorized` znači istekla sesija, isti tok kao 401.
- Podrazumevani reconnect iz socket.io-client. Posle ponovnog povezivanja: invalidate `['notifications']`
  (ako ruta radi), da bi se pokupilo ono što je stiglo dok je veza bila prekinuta.
- `useSocketEvent(event, handler)`: handler u ref-u, `socket.on` / `off` u efektu, bez dupliranja u StrictMode.
- `notificationSync`, montiran jednom u `RootLayout`:
  - **dedup**: `Set` viđenih `id` (i provera u kešu) pre umetanja;
  - `setQueryData` dodaje stavku na vrh liste i povećava `unread_count`;
  - `new_transit` invalidira `['trails', trail_id, 'transits']`;
  - `role_decision` invalidira `['me']` i `['me','role-requests']`;
  - Sonner toast sa tekstom iz `i18n` (tip + naziv staze ili vrsta nevremena), plus `aria-live` region.
- Admin: `role_request:created` / `updated` upisuju u `['admin','role-requests','pending']`
  (dodavanje ili uklanjanje po id), uz live region „Novi zahtev od …”.
- Prikazani tekst obaveštenja gradi se iz `type` i `data` (srpske etikete). Serverski `title` /
  `message` (engleski) se ne prikazuju.

---

## 9. Greške

- `ApiError` nosi `status`, `code`, `fields` i dodatna polja.
- `i18n/errors.ts` mapira `code` u srpsku poruku, sa opštim fallback-om.
  Mrežna greška: „Server nije dostupan. Proverite vezu i pokušajte ponovo.”
- `QueryBoundary` / `<QueryState>` daje četiri stanja iz DESIGN §11, plus peto: `isNotImplemented(error)` → `NotAvailable` panel.
- Router `errorElement` po ruti (render greške ostaje lokalna), plus 404 stranica.
- Prognoza ima svoju granicu: greška ili 501 u `TrailWeather` nikad ne ruši detalj staze, a
  `WeatherPanel` dobija `unavailable`.
- Retry: 0 za 4xx, 1 za mrežu / 5xx; mutacije bez retry-ja.

---

## 10. Okruženje

- `frontend/.env.example`: `VITE_API_URL=http://localhost:5000/api` (primer; `.env` se ne commituje).
- `config/env.ts` validira na startu; `API_ORIGIN = new URL(VITE_API_URL).origin` za socket.
- Nigde hardkodovan `localhost`.
- Docker (faza 9): Vite build, statički server (nginx), `VITE_API_URL` kao build argument.
  Usklađuje se sa timskim compose-om kada bude postojao (izvan `frontend/` samo uz dozvolu).

---

## 11. Pokrivenost specifikacije

| SPEC | Funkcija | Ruta / komponenta | API | Faza | Stanje backenda |
|---|---|---|---|---|---|
| 3.1 | Prijava, JWT, istek | `/prijava`, `LoginForm`, `AuthProvider` | `/auth/login`, `/auth/me` | 2 | radi |
| 3.1 | 3 neuspela pokušaja, blokada | `LoginForm` (odbrojavanje) | 401 / 423 polja | 2 | radi |
| 3.1 | Odjava (crna lista) | meni u headeru | `/auth/logout` | 2 | radi |
| 3.2 | Registracija (ime, prezime, email, datum rođenja, pol, država, ulica, broj, lozinka) | `/registracija` | `/auth/register` | 2 | radi |
| 3.2 | Uloge planinar / autor / admin | `guards`, `permissions` | `/auth/me` | 2 | radi |
| 3.2 | Izmena profila, slika profila | `/profil` `ProfileForm`, `ImagePicker` | `PUT /users/me`, upload | 6 | radi / upload 501 |
| 3.2 | Promena lozinke | `/profil` `PasswordForm` | `PUT /users/me/password` | 6 | radi |
| 3.2 | Zahtev za ulogu autora | `/profil` `RoleRequestPanel` | `/role-requests*` | 6 | 501 |
| 3.2 | Admin: lista i brisanje korisnika | `/admin/korisnici` | `/admin/users*` | 8 | 501 |
| 3.2 | Admin: odobri / odbij uz razlog, real-time | `/admin/zahtevi`, `RejectDialog` | `/admin/role-requests*`, `role_request:*` | 8 | 501 |
| 3.3 | Početna, popularne staze | `/` | `/trails/popular` | 3 | 501 |
| 3.3 | Pretraga i filteri | `/staze` | `GET /trails` | 3 | radi |
| 3.3 | Detalj staze (sva polja, oznake, koraci) | `/staze/:id` | `/trails/{id}` | 4 | radi |
| 3.3 | Kreiranje / izmena / brisanje (samo autor) | `/staze/nova`, `/izmena`, dijalog za brisanje | `POST/PUT/DELETE /trails` | 5 | radi |
| 3.3 | Slika staze | `ImagePicker` u `TrailForm` | upload | 5 | 501 |
| 3.3 | Ocena 1–5 | `RatingControl` | `/trails/{id}/rating` | 4 | radi |
| 3.5 | Omiljene | `FavoriteToggle`, `/omiljene` | favorite, `/users/me/favorites` | 4, 6 | radi |
| 3.5 | Praćenje + real-time novi prelazak | `FollowToggle`, `/pracene`, `notificationSync` | follow, `notification` | 4, 6, 7 | radi |
| 3.4 | Zapis prelaska (datum, h + min, km, vreme, slika) | `TransitForm` na detalju | `POST /trails/{id}/transits` | 4 | radi |
| 3.4 | Lista prelazaka + rekord | `TransitList`, `RecordCallout` | `GET …/transits` (`record`) | 4 | radi |
| 3.4 | Dnevnik: pregled / izmena / brisanje svojih | `/dnevnik` | `/users/me/transits`, `/transits/{id}` | 6 | radi |
| 3.6 | Temperatura, vetar, padavine, vidljivost, 3 dana | `TrailWeather` → `WeatherPanel` | `/trails/{id}/weather` | 4 | radi |
| 3.6.2 | live / stale / unavailable, izolacija greške | `WeatherPanel` stanja | `status` | 4 | radi |
| 3.6.3 | Upozorenje o nevremenu (real-time + lista) | `notificationSync`, `/obavestenja` | `notification`, `/notifications` | 7 | worker stub, lista 501 |
| 3.7 | Komentari (naslov, tekst, slika), brisanje svojih | `CommentList`, `CommentForm` | `/trails/{id}/comments`, `/comments/{id}` | 4 | radi (slika 501) |
| 3.8 | Profil autora (podaci, pridruživanje, broj staza, prosek, najviši vrh, staze) | `/autori/:id` | `/authors/{id}` | 6 | radi |
| 3.9 | Statistika, PDF izveštaj (POST → polling 1–2 s → download blob) | `/admin` `ReportPanel` | `/admin/stats`, `/admin/reports*` | 8 | 501 |
| 3.10 | Top autori | sekcija na početnoj | `/authors/top` | 3 | 501 |
| 5 | Validacija na klijentu | Zod šeme | | sve | |

---

## 12. Dizajn za nove stranice

Sve stranice prate DESIGN.md §12 i postojeće komponente. Nema novih boja ni veličina; nove komponente
(`Dialog`, `Pagination`, `Tabs`, `feedback/*`, `ImagePicker`, tabele) se dokumentuju u DESIGN §10 u
istoj izmeni. Početna zadržava odobreni izgled: sekcije se iz `src/prototype/sections/` premeštaju u
`features/` i hrane pravim podacima. Pre i posle se porede dimenzije i stilovi elemenata
(postojeći `.prototype-shots/dump.sh`), a razlika je dozvoljena samo u sadržaju.

Admin interfejs je gušći, ali u istom stilu:
- hairline tabele sa Stone zaglavljem i `tnum`;
- bočni meni;
- brojke samo iz `/admin/stats`;
- dijalog za odbijanje sa obaveznim razlogom;
- traka napretka izveštaja, pa dugme „Preuzmi PDF”.

---

## 13. Faze

Legenda: ✅ može odmah · ⚠️ delimično (UI gotov, deo čeka backend) · ⏳ čeka backend za verifikaciju.

### Faza 1: Temelji ✅
- **Obim:** instalacija zavisnosti (Context7 za verzije), `config/env`, `api/client` + `errors`,
  `queryClient`, router + `RootLayout` (postojeći header, footer i tab bar), `feedback/*`, `Dialog`,
  `Pagination`, `i18n/errors`, proširen `types/api.ts` i `labels.ts`, Vitest + MSW setup, `.env.example`, 404.
  Početna se privremeno renderuje kao ruta `/` bez vizuelne promene.
- **Fajlovi:** `src/app/*`, `src/api/*`, `src/config/env.ts`, `src/components/feedback/*`, `src/components/ui/Dialog.tsx`, `src/test/*`, `package.json`, `vite.config.ts` (vitest), `main.tsx`, `App.tsx` (uklanja se).
- **Prihvatanje:** build, lint i tsc prolaze; početna je identična (dump 0 razlika); testovi za `apiFetch` (Bearer, ApiError parsiranje, 501, mreža).
- **Rizici:** TS 7 i kompatibilnost tipova biblioteka; React Router v7 API (proveriti Context7).
- **Skills:** Context7, vercel-react-best-practices.

### Faza 2: Autentifikacija i autorizacija ✅
- **Obim:** `/prijava`, `/registracija` (split layout iz DESIGN §12), `AuthProvider`, `tokenStorage`,
  guards, `permissions`, istek sesije, logout, korisnik u headeru (meni naloga), mobilni meni sa focus trap-om.
- **API:** `/auth/*`.
- **Prihvatanje:** sva polja registracije sa validacijom; 401 prikazuje preostale pokušaje; 423
  odbrojava; istek vodi na prijavu sa `next`; zaštićene rute preusmeravaju; logout briše keš.
- **Testovi:** RTL + MSW (login uspeh, 401 / 423, validacija registracije, guard); Playwright na pravom backendu.
- **Skills:** Taste + Frontend Design (auth stranice), Web Design Guidelines, Playwright CLI.
- **Rizici:** token u localStorage (XSS). Ublažava se zabranom `dangerouslySetInnerHTML` i bez trećih skripti.

### Faza 3: Početna i registar staza ⚠️
- **Obim:** sekcije početne na pravim podacima, `/staze` sa filterima u URL-u (search,
  masiv, težina, tip, sort, strana), bottom sheet filtera < 1024, brisanje `src/prototype/` i
  `public/prototype/photos/` (credits se uklanjaju ili zamenjuju).
- **API:** `/trails`, `/mountain-ranges`, `/trails/popular` (501), `/authors/top` (501).
- **Prihvatanje:** filteri preživljavaju reload i dugme za nazad; sva četiri stanja; popularne i top autori pokazuju 501 panel (ili odobrenu zamenu).
- **Rizik:** početna bez fotografija dok upload ne radi (TopoSurface fallback menja vizuelni utisak, pa je potrebna potvrda dizajna).

### Faza 4: Detalj staze i prognoza ✅
- **Obim:** Forest zaglavlje, sva polja i oznake, koraci, `AltitudeRuler`, ocena, omiljene, praćenje,
  `TrailWeather` (live, stale, unavailable, mrežna greška), prelasci + rekord + forma, komentari + forma + brisanje svojih.
- **Prihvatanje:** greška prognoze ne utiče na ostatak strane (test sa MSW 500 i network error);
  autor ne vidi ocenjivanje; optimistične izmene se vraćaju na grešku.
- **Testovi:** RTL za tri stanja prognoze i rollback; Playwright (backend stub circuit breaker-a ne može se izazvati iz UI-ja, pa stanja proveravamo kroz MSW).

### Faza 5: Autorske funkcije ⚠️
- **Obim:** `TrailForm` (fieldseti iz DESIGN §12, sticky traka akcija), nova i izmena, brisanje uz dijalog, `ImagePicker` (501 → neutralno), „Moje staze”.
- **Prihvatanje:** sva polja TrailInput; ne-autor ne vidi akcije i dobija „Nemate pristup” na `/izmena`; 403 je obrađen; promena koordinata invalidira prognozu.

### Faza 6: Korisničke funkcije i profili ⚠️
- **Obim:** `/profil` (podaci, lozinka, slika, zahtev za autora, moje staze), `/dnevnik` (izmena u dijalogu, brisanje uz potvrdu), `/omiljene`, `/pracene`, `/autori/:id`.
- **Blokirano:** role-requests i upload (501 paneli).

### Faza 7: Real-time obaveštenja ⚠️
- **Obim:** `SocketProvider`, `useSocketEvent`, `notificationSync`, Sonner, bedž, `/obavestenja` (označi pročitano / sve).
- **Odmah testabilno:** `new_transit` (dva korisnika, jedan prati, drugi beleži prelazak).
- **Čeka:** `storm_warning` (worker), `role_decision`, lista i read rute (501).
- **Prihvatanje:** bez duplikata posle reconnect-a i u StrictMode; listener-i uklonjeni pri odjavi; reconnect sa novim tokenom.

### Faza 8: Administracija ⏳
- **Obim:** `AdminLayout`, statistika, korisnici (pretraga, filter po ulozi, brisanje uz potvrdu; nema brisanja samog sebe), zahtevi (real-time, odobri, odbij sa obaveznim razlogom), PDF (POST, polling 1–2 s sa `refetchInterval` dok nije `done`/`failed`, download kao blob sa Bearer tokenom).
- **Zavisi** od svih `/admin/*` ruta. UI i MSW testovi mogu odmah; verifikacija na pravom backendu kasnije.

### Faza 9: Integracija i završna provera
- E2E prolaz kroz sve uloge na pravom backendu (`flask seed`), Dockerfile + nginx, `VITE_API_URL` za
  rad na više računara, ažuriranje PROGRESS.md i DESIGN.md, PR prema `main`.

Redosled: 1 → 2 → (3, 4) → 5 → 6 → 7 → 8 → 9. Faze 3–8 grade UI odmah. Delovi koji zavise od 501
ruta se zatvaraju kad backend tim isporuči rute, bez promene arhitekture.

---

## 14. Verifikacija (svaka faza)

1. **Context7** pre svakog prvog korišćenja biblioteke (Router v7, Query v5, RHF/Zod, socket.io-client, Sonner, Vitest/MSW).
2. **vercel-react-best-practices**:
   - lazy rute;
   - bez waterfall-a (paralelni query-ji na detalju);
   - `select` za izvedene podatke;
   - memo samo gde merenje pokaže.
3. **Taste + Frontend Design** pre svake nove stranice; **Web Design Guidelines** audit posle.
4. `npx tsc -b`, `npm run lint`, `npm run build`, `npm test` (Vitest).
5. **Playwright CLI** na 1440×900, 1280×800, 390×844 i 320. Proverava se:
   - nema horizontalnog skrolovanja, jedan `h1`, nema grešaka u konzoli;
   - fokus na prvu grešku;
   - po ulogama planinar / autor / admin, uključujući ručno otvaranje zabranjenih URL-ova;
   - prognoza: stanja `live` / `stale` / `unavailable` i greška;
   - real-time u dva browser konteksta;
   - istek tokena (skraćen `JWT_ACCESS_TOKEN_EXPIRES_MIN` u lokalnom `.env`).
6. **Regresija početne:** dump element-po-element pre/posle u fazama 1 i 3.

**Automatski testovi** (Vitest + RTL + MSW) pokrivaju kritične tokove:
- `apiFetch` i mapiranje grešaka;
- login (401 / 423), istek sesije, guard-ovi;
- validacija registracije, staze i prelaska;
- stanja prognoze i njena izolacija;
- optimistični favorite i rollback;
- dedup obaveštenja i cleanup listener-a;
- odbijanje bez razloga je blokirano;
- polling izveštaja.

## Odluke

Stavke 2 i 3 su prihvaćene uz odobrenje plana (preporučena varijanta). Stavka 1 ostaje otvorena do Faze 3; do tada važi neutralni 501 panel.
1. Popularne staze i top autori dok je ruta 501: neutralni panel (podrazumevano) ili označena zamena preko `GET /trails?sort=rating`?
2. Token u `localStorage` (preživi reload) prihvatljiv?
3. Nove zavisnosti iz §2, uključujući dev test alate (Vitest, RTL, jsdom, MSW) i Sonner.
