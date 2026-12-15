# Frontend progress (handoff)

Last updated 2026-12-15. Read with [CLAUDE.md](CLAUDE.md) (rules, skills workflow),
[DESIGN.md](DESIGN.md) (design system "Outdoor Editorial"), [../docs/API.md](../docs/API.md) (contract),
[../docs/SPEC.md](../docs/SPEC.md) (requirements). Do not duplicate them here.

## Phases

| Phase | Status |
|---|---|
| Tool check (skills, Context7, Playwright CLI) | done |
| Project and backend analysis | done (findings below) |
| `frontend/CLAUDE.md` (workflow + permanent rules) | done |
| Design direction "Teren" | replaced |
| Redesign "Outdoor Editorial" (Oura/Nike/Airbnb principles), written to `DESIGN.md` | approved 2026-12-15 |
| Vite + TS + Tailwind setup and visual prototype (one page) | done, approved |
| Home page approved as the official visual reference; DESIGN.md finalized (tokens, components, states, rules for future pages) | done 2026-12-15 |
| Shared tokens and components extracted (no visual change, verified) | done 2026-12-15 |
| Prototype committed on `feature/nemanja-frontend` (`0236975`) and pushed | done; PR not opened yet (no `gh`) |
| Design-system finalization committed (`e8171a8`) and pushed | done 2026-12-15 |
| Frontend architecture and phased implementation plan, written to [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) | approved 2026-12-15 |
| Phase 1: application foundation (IMPLEMENTATION_PLAN.md §13) | done 2026-12-15, committed `c249c2a` |
| Phase 2: authentication and authorization | done 2026-12-15, committed `d8083db`, pushed; merged to `main` (PR 14, `b0ab768`) |
| Phase 3: homepage integration and trail discovery | done 2026-12-15, committed with phases 4 and 5 |
| Phase 4: trail details and summit weather | done 2026-12-15, committed with phases 3 and 5; rating, comment and transit **forms** left out on request (see phase 4) |
| Phase 5: author functionality and trail management | done 2026-12-15, committed with phases 3 and 4 |
| Phase 6: user functionality and profiles | done 2026-12-15, committed `22da864` with phase 7 |
| Phase 7: Socket.IO and notifications | **done** 2026-12-15, committed `22da864` with phase 6; the list of notifications waits for the Engine (501) |
| Phase 8: administration and reports | **done** in the client (2026-12-15), committed together with the other phases 8 to 9B; every `/admin/*` route of the Engine is still 501 |
| Phase 9A: visual and UX audit of the whole application | **done** 2026-12-15, committed together with the other phases 8 to 9B |
| Phase 9B: final technical testing, real backend integration, compliance with docs/SPEC.md | **done** for what the Engine has (2026-12-15), committed together with the other phases 8 to 9B; blocked parts in [INTEGRATION_STATUS.md](INTEGRATION_STATUS.md) |

## Approved design decisions (details in DESIGN.md)

- Direction "Outdoor Editorial": Paper / Stone / Forest grounds, Lime only on Forest, Moss for
  contours and borders. Fraunces display + Manrope UI, self-hosted.
- Asymmetric compositions (photo apart from type; lead + side cards; register list; Forest band);
  hairlines instead of shadowed cards; pill buttons and chips, 2 px photos, 4 px fields.
- Contour graphics (`ContourField`, `TopoSurface`) as the recurring motif; new logo (summit
  contour + blaze dot).
- Every future page follows DESIGN.md section 12 (auth, trail detail, author form, profiles,
  journal, favourites, notifications, admin).

## Skills (exact names)

`design-taste-frontend` · `frontend-design:frontend-design` · `vercel-react-best-practices` ·
`web-design-guidelines` · `playwright-cli` (CLI command `playwright-cli`, v0.1.26, global npm) ·
`find-skills` · Context7 connector tools `resolve-library-id` / `query-docs`
(Context7 *plugin* needs OAuth via `/mcp`; the connector works). Project skills live in
`../.claude/skills/` and load only when the session runs in `Traily/`.

## Stack (installed)

React 19.3, TypeScript 7.0, Vite 8.4, Tailwind 4.3 (`@tailwindcss/vite`, tokens in
`src/index.css` `@theme`, defaults cleared), lucide-react, `@fontsource-variable/fraunces`,
`@fontsource-variable/manrope`, oxlint.
Added in phase 1 (plan §2, versions checked on npm + Context7): `react-router` 8.5.4 (the plan said
v7; v8 is current and keeps `createBrowserRouter`/`lazy`, `RouterProvider` from `react-router/dom`),
`@tanstack/react-query` 5.108, `react-hook-form` 7.93, `zod` 4.6, `@hookform/resolvers` 7.0,
`socket.io-client` 4.8, `sonner` 2.0. Dev: `@tanstack/react-query-devtools`, `vitest` 5.1, `jsdom` 31,
`msw` 3.0 (renamed option: `onUnhandledFrame`), `@testing-library/react` 16 + `dom` + `user-event`.
RHF, Zod (forms) and socket.io-client are installed but first used in phases 2 and 7.

## Architecture decisions

- Planned layout: `src/api` (fetch wrapper, Bearer, ApiError, global 401), `src/types` (API.md §2),
  `src/i18n` (enum labels, error mapping by `code`), `src/auth`, `src/realtime`, `src/features/*`,
  `src/components`, `src/pages`. Exists now: `types/api.ts`, `i18n/labels.ts`, `lib/format.ts`,
  `lib/contours.ts`, `components/{ui,layout,trail,weather}` (inventory: DESIGN.md section 10).
- Tokens only from `src/index.css` `@theme` (incl. `text-label`, `text-small`, `text-h2-sm`,
  `lime-hover`); shared `ChoiceChip`, `SectionHeading`, `Avatar`, `Logo`.
- Sections that take no props are `memo`-ized so typing in the hero search re-renders only the
  search-related parts; sorting uses `toSorted` (vercel-react-best-practices).
- `src/prototype/` (mockData, filters, sections) and `public/prototype/photos/` are **temporary**:
  delete when API integration starts. Reusable components stay.
- Never show raw server `message` (mixed English/Serbian); map by `code` + field.
- No runtime requests to third-party hosts (fonts self-hosted, photos local, no map tiles).
- URLs from `VITE_API_URL`; dev port 5173 must match backend `CLIENT_URL`.

## Phase 1: what exists (2026-12-15)

Layers: `pages → features (phase 2+) → components / api / app / realtime → lib / types`.

| Area | Files | Notes |
|---|---|---|
| Env config | `src/config/env.ts`, `src/vite-env.d.ts` | `VITE_API_URL` validated at startup (http/https URL, trailing `/` stripped); `apiOrigin` for Socket.IO. Missing/invalid → console warning, static pages still render, API calls fail with `CONFIG_ERROR` (Serbian message). Validated by hand to keep Zod out of the initial bundle. |
| HTTP client | `src/api/client.ts` | `apiFetch` / `api.get/post/put/delete`; query string skips empty values; JSON, `FormData` (upload), `blob` (PDF); 204 → `undefined`; abort signal passthrough; `setAccessTokenProvider()` hook for phase 2. |
| Error normalization | `src/api/errors.ts`, `src/i18n/errors.ts` | `ApiError {status, code, fields, extra}` for every failure, incl. client codes `NETWORK_ERROR`, `CONFIG_ERROR`, `UNKNOWN_ERROR` (non-contract bodies, e.g. proxy 502). `isNotImplemented`, `isUnauthorized`, `isTransient`. Serbian text by `code`; `fieldErrors()` maps `VALIDATION_ERROR.fields` to Serbian per field (never server text). |
| Session hook | `src/api/sessionEvents.ts` | `onSessionExpired` / `emitSessionExpired`: QueryCache + MutationCache emit it on any 401 `UNAUTHORIZED`; phase 2 AuthProvider subscribes. |
| Query | `src/app/queryClient.ts`, `src/api/queryKeys.ts` | staleTime 30 s; retry once only for network/5xx (never 4xx/501); mutations no retry; no toasts for request errors. Central key factory (plan §5 hierarchy) so features invalidate each other by prefix. |
| Router | `src/app/router.tsx`, `paths.ts`, `layouts/RootLayout.tsx`, `RouteError.tsx` | Data mode. Root layout (skip link, header, `main#glavni`, footer, tab bar, `ScrollRestoration`) with `AppCrash` boundary; pathless child with `RouteError` (keeps the chrome). Registered: `/` (eager) and `*` 404. `paths.ts` holds every plan §4 path; later phases register their pages there as `lazy`. |
| Providers | `src/app/AppProviders.tsx`, `src/main.tsx` | QueryClientProvider (one client per tree) → router; `AppToaster`; devtools only in dev with `VITE_ENABLE_QUERY_DEVTOOLS=true` (lazy chunk). Slots documented for AuthProvider / SocketProvider. |
| Toasts | `src/app/AppToaster.tsx`, `src/app/toast.ts` | Sonner, unstyled + tokens, Serbian container label, above the phone tab bar; `showRealtimeToast({id,…})` dedupes by id. Real-time events only (DESIGN §11). |
| Real-time contract | `src/realtime/events.ts` | Typed `ServerToClientEvents` from API.md §8 (`notification`, `role_request:created`, `role_request:updated`); the connection is phase 7. |
| Types / labels | `src/types/api.ts`, `src/i18n/labels.ts` | All API.md §2–§7 shapes (User, RoleRequest, Paginated, inputs, Comment, AuthorProfile, TopAuthor, TrailTransitsPage, Notification as a union by `type`, NotificationsPage, AdminStats, ReportStatus…); labels for role, gender, notification type, storm kind, request status. |
| UI | `components/feedback/*`, `ui/Dialog.tsx`, `ui/Pagination.tsx`, `ui/Field.tsx` (`TextAreaField`), `pages/NotFoundPage.tsx` | Documented in DESIGN.md §10. |
| Home | `pages/HomePage.tsx` → `prototype/PrototypeHome.tsx` | The old `App.tsx` composition moved unchanged into `src/prototype/` (deleted in phase 3). `App.tsx` removed. |
| Tests | `vite.config.ts` (`test`), `src/test/{setup,server}.ts`, `src/api/client.test.ts`, `src/components/ui/Dialog.test.tsx` | Vitest + jsdom + MSW; fixed test host `http://engine.test/api` (independent of `.env`). Scripts: `npm test`, `npm run test:watch`, `npm run typecheck`. |

Decisions: the 404 is eager (tiny; also used by `RouteError`); pagination on phones shows arrows +
"Strana X od Y" (numbers overflowed at 320 px); `ConfirmDialog` focuses "Odustani" first;
header/footer links are still the prototype `#` anchors (they become router links with real auth in
phases 2–3).

### Environment

`.env` is gitignored (`.env`, `.env.*`, except `.env.example`). The `.env.example` file could not be
created in this session (the agent's permission settings deny writing `.env*` files); create
`frontend/.env.example` and `frontend/.env` with:

```
VITE_API_URL=http://localhost:5000/api   # Engine host when running across machines
VITE_ENABLE_QUERY_DEVTOOLS=false
```

### Phase 1 verification (2026-12-15)

- `npx tsc -b`: pass. `npm run lint` (oxlint): 0 warnings. `npm test`: 2 files, 12 tests pass
  (`apiFetch`: Bearer present/absent, JSON body + 204, contract error with `remaining_attempts`,
  validation fields → Serbian, 401 UNAUTHORIZED, 501 not retryable, network error, proxy 502,
  blob; `ConfirmDialog`: labelling and actions).
- `npm run build`: pass. Initial JS 456.6 kB (140.1 kB gzip), was 292 kB (89.6 kB gzip) before
  phase 1 (router + Query + Sonner); under the 500 kB warning.
- Home regression (Playwright CLI, `.prototype-shots/dump.sh`, before/after in
  `.prototype-shots/phase1/`): 0 differences in all 1006 elements at 1440 and 965 at 390; the only
  new element is Sonner's empty toast region (0 px tall). Viewport and full-page screenshots at
  1440×900 and 390×844 are byte-identical.
- Routes at 1440, 1280, 390, 320: `/` and unknown paths (`/staze/12` is a 404 until phase 4): one
  `h1`, `main#glavni`, no horizontal overflow, 0 console errors (one expected warning: no `.env`).
- Shared components checked in the browser on a temporary page (removed afterwards): `QueryState`
  with a real `apiFetch` (→ CONFIG_ERROR message), 501 panel, network error + retry, empty state,
  skeleton, success, form alert, textarea error, pagination (click changes page; no overflow at 320
  after the fix), dialog (modal, focus inside and trapped, Esc and backdrop close, focus returns,
  scroll lock released), toast (renders with Serbian text).
- Web Design Guidelines audit of the new components: fixed missing `overscroll-contain` / max
  height on the dialog; "Title Case" rule not applied (DESIGN.md uses Serbian sentence case).
- Not verified: anything against the real Engine (backend not run in this phase); the devtools
  toggle; dialog/toast with a screen reader.

## Phase 2: authentication and authorization (2026-12-15)

### What exists

- **Session** (`src/auth/`): `tokenStorage.ts` (localStorage key `traily.accessToken`, drops
  expired/malformed tokens at start, cross-tab `storage` sync), `AuthProvider.tsx` (`['me']` query
  = the user, login, logout, expiry), `authContext.ts` + `useAuth.ts`, `api.ts` (only
  `/auth/login`, `/auth/register`, `/auth/me`, `/auth/logout`), `permissions.ts` (`hasRole`,
  `can.*`), `redirect.ts` (`safeNext`, `loginUrl`), `guards.tsx` (`RequireAuth`, `RequireRole`,
  `GuestOnly`, session pending/error states). `AppRoot.tsx` mounts the provider inside the router.
- **Pages:** `/prijava` (`LoginForm`), `/registracija` (`RegisterForm`), both in `AuthSplit`
  (DESIGN.md §12) with the photo `public/images/staza-ka-tremu.jpg` (copied out of
  `public/prototype/`, credited in the footer line via `photoCredits`). RHF + Zod schemas in
  `features/auth/schemas.ts` mirror the Engine's validators (limits, email regex, password = 8+
  chars with a letter and a digit, birth date not in the future, gender enum); server
  `VALIDATION_ERROR` / `CONFLICT` fields are mapped to Serbian messages on the same inputs.
- **Login feedback** from the server only: 401 `INVALID_CREDENTIALS` → form alert + "Još N
  pokušaja…" from `remaining_attempts`, password cleared and focused; 423 `ACCOUNT_LOCKED` →
  `NoticeBand` with an m:ss countdown from `retry_after_seconds` (clamped to it), submit disabled
  for that address only; network / 5xx → `errorMessage`. No client attempt counter, no password
  recovery (not in the contract).
- **Registration:** grouped fieldsets (Lični podaci, Adresa, Podaci za prijavu), no role field (the
  Engine forces `hiker`), `password_confirm` stays client-side; 409 → email field + alert with a
  login link; after 201 an automatic login, or `/prijava?registrovan=1` if that fails.
- **Navigation by session** (`RootLayout` → `Visitor` = pending / guest / member): header guest
  buttons or `AccountMenu`, "Objavi stazu" only via `can.createTrail` (author, admin),
  "Administracija" only for admins, full-screen menu with focus trap and account block, tab bar
  variants, footer account column → real routes. The mock user, the bell and the fake unread count
  are gone (bell returns in phase 7). Placeholder pages `/staze/nova` (author) and `/admin`
  (admin) exist only to carry the guards (`ComingSoonPage`).
- **Shared additions:** `PasswordField`, `ButtonLinkTo`, `ChoiceGroup`/`ChoiceChip` `inputRef` +
  `onBlur` (RHF focus on error), `useNow`, empty `FormAlert`/`SuccessStatus` take no space,
  `scroll-padding-bottom` on phones (tab bar never covers a focused field). DESIGN.md §10 and
  Navigation updated.

### Security decisions

- **Token in localStorage** (accepted with the plan). Tradeoff: readable by any script that runs
  on the origin (XSS). Mitigations: no `dangerouslySetInnerHTML`, no third-party scripts, fonts and
  photos self-hosted, the token is never logged or put in URLs, 60-min lifetime, logout blocklists
  it on the server. httpOnly cookies would need backend changes (the Engine reads only the
  `Authorization` header); sessionStorage would log users out in every new tab.
- **No refresh token** (none in the contract): at expiry the user logs in again and returns to
  the same page (`next`).
- `exp` is decoded without verification only to schedule the end of the session (10 s early); the
  Engine stays the authority. Role and identity come from `GET /auth/me`, never from the token.
- **Expiry once:** `apiFetch` reports a 401 `UNAUTHORIZED` together with the token it sent; the
  provider ends the session only if that token is still current, so parallel 401s and late
  401s from an older token are ignored. Guards and the provider target the same URL
  (`sessionEnd` = `expired` / `logout`), so there are no redirect loops; logout goes home without
  the expired notice. A revoked token at startup becomes anonymous silently.
- **Cache isolation:** login, logout, expiry and a session change in another tab call
  `queryClient.clear()` before the new user is set.
- `next` is accepted only as a same-origin path (`safeNext`: no `//`, `/\`, schemes, or auth pages).
- Frontend guards are convenience only; every permission is enforced by the Engine.

### Routes

`/` home (prototype), `/prijava` and `/registracija` (guests only; signed-in users go to `next`),
`/staze/nova` (author or admin, placeholder), `/admin` (admin, placeholder), `*` 404. Guests on a
protected route → `/prijava?next=…`; expired session → `/prijava?next=…&sesija=istekla`; wrong
role → 403 page inside the layout.

### Verification (2026-12-15)

- `npx tsc -b`, `npm run lint` (oxlint), `npm run build`: pass (main chunk 484 kB / 149 kB gzip;
  RHF + Zod in a lazy 126 kB chunk loaded only by the auth pages).
- **Vitest + MSW: 59 tests pass** (47 new: `src/auth/auth.test.tsx`, `redirect.test.ts`,
  `tokenStorage.test.ts`; helper `src/test/renderApp.tsx` runs the real route table in a memory
  router). Covered: login success + safe `next`, open-redirect rejection, client validation,
  invalid credentials with remaining attempts, 423 countdown and its end, network and server
  errors, registration success (payload, no role) + auto-login, auto-login failure, invalid data,
  duplicate email, server field mapping, session restore, revoked token, expired token at start,
  server down while checking (retry), parallel 401s → one redirect, late 401 from an old token,
  timer expiry, logout (blocklist call, cache cleared), logout with a network failure, account
  switch cache isolation, guest redirect, role matrix (hiker/author/admin × `/staze/nova`,
  `/admin`), "Objavi stazu" visibility, signed-in user kept off `/prijava`.
- **Real Engine** (Flask on :5000 with Postgres + Redis from the dev compose, Vite on :5174 with
  `VITE_API_URL`, `CLIENT_URL` env override; playwright-cli scripts, throwaway `@example.com`
  users): guest → `/staze/nova` → login with `next`; registration (client errors, mismatch,
  success, auto-login, hiker gets 403 on `/staze/nova` and `/admin`, no "Objavi stazu"); account
  menu + Esc focus return; reload restores the session; `/prijava?next=/admin` while signed in
  redirects; logout clears the token and the old token then gets 401 from `/auth/me`; duplicate
  email (409, uppercase variant); 2 wrong passwords → "Još 2 / Još 1 pokušaj", then a correct
  login works; 3 wrong → 423 band with 15:00 countdown, submit enabled for another address;
  Engine unreachable → network message; revoked token on reload → silently anonymous; real
  expiry with `JWT_ACCESS_TOKEN_EXPIRES_MIN=1` → redirect after ~50 s to
  `/prijava?next=%2Fstaze%2Fnova&sesija=istekla`, logging in again returns to `/staze/nova`.
  Console: only the browser's own resource lines for the expected 401/423/refused responses.
- **Only with MSW:** author and admin roles (no admin credentials available locally, the admin
  password lives in the backend `.env`, and role requests are 501), 5xx responses, parallel and
  late 401s, `/auth/me` failing while restoring.
- Screenshots 1440, 1280, 390, 320 (`.prototype-shots/phase2/`): login, registration with errors,
  lockout, account menu, phone menu, guest home; no horizontal overflow. Home page `<main>`:
  0 differences in 907 elements at 1440 against the phase 1 baseline; at 390 only the fixed tab
  bar icons differ (intended).
- Web Design Guidelines audit of the auth pages and navigation: fixed tab bar could cover a
  focused field (→ `scroll-padding-bottom`), `autoComplete="off"` on the street number.

## Phase 3: homepage and trail discovery (2026-12-15)

### What exists

- `src/prototype/` and `public/prototype/photos/` are deleted: **no mock data is left in app code**
  (the old transit form is in git history at `fc0a632`, `src/prototype/sections/TransitFormSection.tsx`).
- `src/features/trails/`: `api.ts` (typed GETs), `queries.ts` (query options, `useTrailSearch`),
  `filters.ts` (one filter object ⇄ URL ⇄ API params), `TrailFilterFields.tsx`, `TrailRegister.tsx`
  (`preview` on the home page, `full` on `/staze`).
- `src/features/home/`: Hero, Popular, Register, FeaturedTrail, Transit sections; each loads its own data.
- `src/pages/TrailsPage.tsx`, `src/pages/TrailPlaceholder.tsx`.
- `src/lib/`: `useDebouncedDraft` (text that commits after a pause and follows Back/Forward),
  `useHashTarget` (keeps `/#prelasci` in place while data loads), `media.ts` (image URLs).
- Cards link to `/staze/:id`; a missing or broken photo falls back to `TopoSurface`.

### Routes

| Route | State |
|---|---|
| `/` | real data |
| `/staze` | real data; URL: `q, masiv, tezina, tip, duzina_od/_do, uspon_od/_do, trajanje_od/_do, sort, strana` |
| `/staze#pretraga` | same page, cursor in the search field (header icon, phone tab "Pretraga") |
| `/staze/:id` | **placeholder** that says it is not ready (phase 4) |

Header: Staze, Popularne, Prelasci. "Autori" was removed until `/authors/top` works.

### Endpoints, filters, orders

`GET /mountain-ranges`, `/trails`, `/trails/popular` (501 → fallback), `/trails/{id}`,
`/trails/{id}/transits?per_page=1` (record), `/trails/{id}/weather`.

- **Server filters:** name, mountain range, difficulty, type. **Orders:** rating, favorites, newest.
- **Length, ascent, duration:** the API has no such parameters. `completeTrailsQuery` loads *every*
  page of the server-filtered set (`per_page=100`) and filters and pages that, so counts are exact.
  Above 500 matches it asks for a narrower search instead of showing partial results.
- **Not possible:** tags (marked, water, hut, kids, pets): `TrailListItem` does not carry them.
- Search is debounced 350 ms and cancelled through `signal`. staleTime: ranges ∞, popular 60 s,
  weather 5 min, the rest 30 s.

### Decisions to confirm

- Popular trails: while the route is 501 the section shows `GET /trails?sort=rating` under the approved
  heading "Najbolje ocenjene staze"; it becomes "Popularne staze" by itself when the route works.
- Home page content that changed because the mock version could not be honest: the hero card shows the
  peak height (1565 m, a fact about the photo) and the number of Rtanj trails; the featured trail has
  "Otvori stazu" / "Sve staze na masivu" instead of fake favourite / follow / rating toggles; the
  transit form (it only pretended to save) became a list of what is recorded plus "Izaberite stazu".
  The form returns on the trail page.

### Verification (2026-12-15)

- `tsc -b`, oxlint, `npm run build`: pass. Vitest: **85/85** (8 files; 26 new, MSW).
- **Real Engine, isolated:** a temporary database (`drs_e2e`, Redis DB 9, port 5001) filled through the
  API with 30 trails, ratings, favorites and transits, then removed. Playwright: hero search → `/staze`,
  all filters and orders, range counts checked against the raw API, Back / Forward / reload, pages,
  phone sheet (Esc, focus return), broken photo, live weather.
- **MSW or intercepted only:** network failure and retry, 501 for `/trails`, more than 500 matches,
  author-only "Objavi stazu".
- **Dev database:** had 0 trails; filled on 2026-12-15, see "Demo data" below.
- 1440×900, 1280×800, 768×1024, 390×844, 320: no horizontal overflow; the only console error is the
  browser's line for the 501 from `/trails/popular`. Screenshots: `.prototype-shots/phase3/`.
- Web Interface Guidelines audit: field `name`s, long trail names wrap, anchor offset counted twice,
  duplicate radio group names in bar and sheet: fixed.

### Demo data (2026-12-15)

**Why the pages were empty:** the database had no trails. Engine, CORS, `VITE_API_URL` and response mapping
were fine (`GET /trails` → 200, `total: 0`, no login needed); `flask seed` creates only the admin and the 12
mountain ranges. Since the backend works, no MSW mock mode was added.

- `scripts/demo-data/` (see its README): `npm run demo:seed` / `demo:clear`, through the documented API
  only. The local database now has 22 trails, with ratings, favorites and transits from 4 throwaway hikers.
- Photographs: 21 from Wikimedia Commons, each of the place it illustrates; credits in
  `src/content/demoTrailPhotos.json` and `DemoDataNote` (footer, development builds only).
- Limits: every trail belongs to the admin (no author account can be created while role requests are 501);
  no Ovčar or Kablar (their range is not seeded and the API cannot add one).
- Verified on `localhost:5173` against raw API rows: 28 searches and filter combinations, all three orders
  across both pages, pagination, clear, keyboard order, loading, empty, error and retry, 1440 to 320 px.
- Fixed: "Najviša tačka" was cut off in phone cards (now "Vrh" at that width, full text for screen
  readers); an empty light strip under the register on phones; an address opened directly
  kept the previous address's scroll position and ignored its hash (`scrollKey` in `RootLayout`).
- Trail list, filters, cards and pagination read against Web Design Guidelines: no further changes needed.

## Phase 4: trail details and summit weather (2026-12-15)

### What exists

| Area | Files |
|---|---|
| Page | `pages/TrailPage.tsx`: four parallel requests; only the trail decides whether there is a page |
| Sections | `features/trail/*`: header, actions, weather, route, preparation, marks, crossings, comments |
| Data | `features/trails/{api,queries,mutations}.ts`: `trailTransitsQuery` (6 per page), `trailCommentsQuery` (5), `useTrailToggle` (optimistic, rolled back on error) |
| Weather | `components/weather/{WeatherPanel,WeatherWarning}.tsx`, `severeWeather.ts` |
| Routes | `/staze/:id` (real), `/autori/:id` (placeholder until phase 6, linked from the trail) |

Endpoints: `GET /trails/{id}`, `/trails/{id}/weather`, `/trails/{id}/transits`, `/trails/{id}/comments`,
`PUT` and `DELETE /trails/{id}/favorite` and `/follow`.

### Weather states

- **live**: reading, three days, time of update. **stale**: same data, warning in words, "Poslednje
  poznato" instead of "Sada", time only when `fetched_at` is given. **unavailable**, a failed request and
  501: a compact message inside the panel. Every state except live is announced (`role="status"`).
- The Engine owns caching, the backup and the circuit breaker. The client asks once, with no automatic
  retry, polling or focus refetch; "Proveri ponovo" sends one request per click.
- Severe days are marked by the backend's default thresholds (60 km/h, 20 mm, WMO ≥ 95), as a reading aid.
- How to switch states locally: `scripts/demo-data/README.md`.

### Decisions to confirm

- The approved plan puts rating, the transit form and comments with deletion in phase 4; the phase 4
  request asked for read-only. They are not built. Slots: `action` of `TrailTransits` and
  `TrailComments`, `ratingAction` of `TrailComments`. Until then "Zabeležite prelazak" on the home page
  leads to trails that have no form.
- No map: DESIGN.md forbids third-party requests at runtime; the summit is given as coordinates.
- Unset marks read "Nije navedeno": the API cannot tell "no" from "not said".

### Verification (2026-12-15)

- **Real Engine, Playwright CLI:** populated and empty trail at 1440×900, 1280×800, 1024, 768×1024,
  390×844 and 320: no horizontal overflow. All three weather states (Redis keys); favourite and follow on
  and off, kept after a reload; guest → login → back; comment paging; 404; `/staze/abc`.
- **Real Engine with an intercepted request:** failed weather and retry, failed favourite, extreme
  lengths of names, comments and figures.
- **MSW only:** 401 during an action, revoked token, 403, 501, author's own trail, severe weather,
  `stale` without a time.
- `src/test/trailDetail.ts` + `pages/TrailPage.test.tsx`: 31 tests; whole suite 116/116. No mock mode in the app.
- Console: only the browser's own lines for 404 and, on the home page, 501 from `/trails/popular`.

### Demo data

`scripts/demo-data/details.mjs`: longer steps for 6 trails, 15 comments, crossings with photographs. The
demo `Midžor` trail has 8 crossings and 6 comments; `Divčibare – Kraljev sto` has none and no photograph.

## Phase 5: author functionality and trail management (2026-12-15)

### Routes (all under `RequireRole author`; admins pass, as in the Engine)

| Path | Page |
|---|---|
| `/staze/nova` | `NewTrailPage` (replaces the placeholder) |
| `/staze/:id/izmena` | `EditTrailPage`; also needs `can_edit` from the API, otherwise a 403 page |
| `/moje-staze` | `MyTrailsPage`; URL state `q`, `sort`, `strana` |

Entry points: "Moje staze" in the account menu and phone menu, "Objavi stazu" in the header, owner
controls on the trail page (`OwnerActions`, only when `can_edit`).

### Endpoints

| Endpoint | Used for | Engine |
|---|---|---|
| `POST /trails`, `PUT /trails/{id}`, `DELETE /trails/{id}` | create, edit, delete | works, verified for real |
| `GET /trails?author_id=` with `search`, `sort`, `page` | Moje staze | works, verified for real |
| `GET /trails/{id}` | prefill (always refetched before editing) | works |
| `GET /mountain-ranges` | select | works |
| `POST /uploads/images` | photograph | **501** |

### Form architecture (`features/trail-form/`)

- `schema.ts`: Zod schema from text inputs to `TrailInput`, `toFormValues` (edit), `FIELD_ORDER`,
  `serverFields` (Engine field → form field and Serbian text), `openFields` (what is missing).
- `TrailForm.tsx`: one React Hook Form for both modes; seven sections, section list, live ruler, action bar.
  `progress.ts` holds the sections; `StepsField` uses `useFieldArray`; `TrailFormReview` is the preview.
- `src/lib/useUnsavedGuard.ts`: question before leaving (`useBlocker`), `beforeunload`, and a `sessionStorage` copy per
  user when the 60-minute session ends in the middle of the form. Cleared on save, leaving and "Odbaci unos";
  never written on logout.
- `features/uploads/`: the file goes out when chosen; `fetch` reports no upload progress, so there is a state, not a percentage.

### Validation

Same as the Engine's `_validate_trail_input`: everything required except the photograph and tags; name ≤ 200;
length > 0; ascent, summit ≥ 0 (whole); latitude ±90, longitude ±180; duration > 0 (hours + minutes ≤ 59);
group ≥ 1 and max ≥ min; at least one segment, none empty; image JPG/PNG/WebP ≤ 5 MB. Decimal comma or dot,
"2.169" is read as 2169. Client-only limits: summit ≤ 8,849 m; whole numbers up to nine digits (database integer).

### Cache

`useSaveTrail`, `useDeleteTrail` (`features/trails/mutations.ts`): the answer becomes the cached detail; trail lists,
popular, authors and the user's lists are invalidated; the forecast is dropped when the summit moves; a deleted
trail's data is removed only after leaving its page.

### Verification (2026-12-15)

- `tsc -b`, `npm run lint`, `npm run build`: pass. Vitest 173/173 (57 new: `schema.test.ts`, `authorTrails.test.tsx`).
- **Real Engine**, as the documented dev admin: login → empty submit → invalid values → reorder → upload (real 501) →
  leave dialog → double click on publish (one `POST`, 201) → edit (200) → found in Moje staze and `/staze` → delete (204) →
  404 page. The test trail was deleted; the 22 demo trails are unchanged. A hiker account is refused on all three
  routes and sees no owner controls. Later repeated with a real `author` account: create, edit, delete its own trail;
  no controls and a 403 page for the admin's trail.
- **MSW only** (`src/test/authorTrails.ts`, never in the bundle): successful upload, 403/404/500/501/network answers on save and delete, field errors from the Engine, expired session.
- Vitest cannot send a jsdom `File` in `FormData`; those tests read the file and drop the body. The multipart
  request itself was sent from the browser.
- Playwright at 1440, 1280, 768, 390 and 320: no horizontal overflow, no console errors besides 501/404;
  every field reached with Tab stays above the sticky bar. Screenshots: `.prototype-shots/phase5/`.

### Form refinement and specification review (2026-12-15)

- Section spacing 96 → 80 px (−17%), phones 80 → 68 px (−15%); gaps between fields 24 → 20 px.
- Section list: current section (`useCurrentSection`, IntersectionObserver), checkmark for finished sections, also
  beside the heading below 1024. `openFields` now tells blank from wrong ("još 2" / "proverite unos").
- Refused attempt: focus on the first open field, the count in the bar turns `danger` and leads to the next open field,
  all missing fields are read out to screen readers.
- Preview: now also equipment, segments and all five marks; every "Nije uneto" / "Proverite unos" leads to its
  field (replaces the separate list of chips). Fixed: a wrong value used to be shown as "Nije uneto".
- Sticky bar: `scroll-padding-bottom` while it is on the page, static in windows up to 480 px tall.
- **Against SPEC §3.3**: all fields are present, "dozvoljeni kućni ljubimci" included (`pets_allowed`). Recommended
  group size is two numbers (min, max), as in the contract.
- **Discrepancy, photograph**: SPEC §3.3 lists "Slika staze" without "opciono", while §3.4 marks the crossing's
  photograph "opciono", so it can be read as mandatory. API.md ("Everything is required except `image_url`"), the
  Engine (`required=False`) and the database (`nullable=True`) make it optional. The form follows the contract.
  Making it mandatory today would block every publication, since `/uploads/images` is 501. For the team to decide.
- Verified as `autor@example.com` on the real Engine: 13 invalid values refused, segments added / moved /
  removed, saved data equal to the entered data, edit, delete, questions on link and Back, `beforeunload` cancelled;
  Tab through the form at 1280 and 390 without a covered field; 1440 to 320 and 844×390. Vitest 184/184.
  Screenshots: `.prototype-shots/phase5b/`.

### Open

- No publication or update date in Moje staze: `TrailListItem` has none.
- Becoming an author is not possible in the app until `/role-requests` and `/admin/*` stop answering 501.

## Phase 6: user functionality and profiles (2026-12-15)

### Routes

| Route | Page | Access |
|---|---|---|
| `/profil` | `ProfilePage` | signed in |
| `/dnevnik` | `JournalPage` ("Moji prelasci") | signed in |
| `/omiljene`, `/pracene` | `FavoritesPage`, `FollowedPage` | signed in |
| `/postani-autor` | `BecomeAuthorPage` | signed in (hikers may send a request) |
| `/autori/:id` | `AuthorPage` | public |

`/staze/:id` gained "Zabeleži prelazak", own-crossing edit/delete, the rating control, the comment form and
comment delete. `AccountMenu`, the full-screen menu and the footer take their links from the session;
`/admin` was not linked from the menus until phase 8.

### Endpoints

`GET|PUT /users/me`, `GET /users/me/{favorites,followed,transits}`, `PUT|DELETE /trails/{id}/{favorite,follow,rating}`,
`POST /trails/{id}/{comments,transits}`, `DELETE /comments/{id}`, `PUT|DELETE /transits/{id}`, `GET /authors/{id}`,
`GET /role-requests/me`, `POST /role-requests`, `POST /uploads/images`.

### Cache and invalidation

- Own lists are loaded whole (`loadAll`, 100 a page), so totals and the heart on cards are complete.
- Favourite / follow: optimistic on the trail and the list, undone per trail on failure; then the trail and the
  list are read again. Favourites also refresh registers, popular, followed and authors.
- Rating: the answer is written into the trail; registers, popular, authors and own lists are refreshed.
- Comment: the trail's comments. Crossing: the trail's crossings and record, the journal, authors.
- Profile: the answer becomes `['me']`; everything that shows the name or photo is refreshed.
- Role request: 409/403 read the requests and the user again. An approved request with an old role refetches `['me']`.
- `sessionGuard` stops a late answer from writing into the next user's cache; logout clears the cache.
- Unsent crossings and comments are kept in `sessionStorage` per user. The profile form is not (personal data).

### Verification (2026-12-15)

- `tsc -b`, lint, build pass; Vitest 225 tests in 12 files (41 new in `pages/member.test.tsx`, fixtures in `test/member.ts`).
- Real Engine, code of `ef8bb7a`, Playwright: favourite, follow, crossing add/edit/delete, rating by keyboard and its
  removal, comment add/delete, profile save and 409, author request and its pending state after a reload, author profile and 404,
  author's menu. Uploads: only the 503 path, because `CLOUDINARY_URL` is not set on this machine.
- Intercepted responses only (Playwright / MSW): rejected and approved requests (`/admin/*` is 501), 501 state,
  a filled highest summit, successful upload.
- 1440, 1280, 768, 390 and 320: no horizontal overflow, console errors, heading jumps, unlabeled fields, buttons
  under 44 px or focus hidden behind bars. Refined after the first screenshots: journal totals, profile side column, order of
  "Postani autor" on phones, "Trajanje" label, footer links. Shots: `.prototype-shots/faza6/` (gitignored).

### Limitations

- No mock mode in the app: MSW runs only in tests, so it cannot reach production.
- Comments cannot be edited (no route). Changing the password exists on the Engine but has no screen (not requested).
- The hiker sees a decision on the request live only once the Engine sends `role_decision` (phase 7 handles it).
- An Engine started before `ef8bb7a` was pulled still answers 501 for uploads and role requests: restart it.

## Phase 7: Socket.IO and notifications (2026-12-15)

### Architecture

| File | Job |
|---|---|
| `realtime/connection.ts` | One connection for one token, without React: opens, retries, closes. `socket.io-client` is loaded only for signed-in users. |
| `realtime/RealtimeProvider.tsx` | Inside `AuthProvider` (`AppRoot`). Connects after `/auth/me` has confirmed the token; a new token or user closes the old connection first. Drops events that arrive for a token that is no longer current. |
| `realtime/payloads.ts` | Checks every payload (socket and REST); an unexpected one is dropped. |
| `realtime/useRealtime.ts` | `useSocketEvent(event, handler)` for features, also for phase 8; `useRealtime()` for the state. Extra client event `recovered`: the connection is back. |
| `features/notifications/` | `NotificationSync` (events → cache and toasts), `cache.ts`, queries, read mutations, bell, rows, texts. |
| `pages/NotificationsPage.tsx` | `/obavestenja` (`RequireAuth`), filter in the URL: `?prikaz=neprocitana`. |

### Events

| Event | Sent by the Engine today | What the client does |
|---|---|---|
| `notification` / `new_transit` | **yes** | list, bell, toast; invalidates the transits of that trail |
| `notification` / `storm_warning` | no (worker is a stub) | list, bell, prominent toast (20 s); invalidates the weather of that trail |
| `notification` / `role_decision` | no (`/admin/*` 501) | list, toast; invalidates `['me']` and the user's requests |
| `role_request:created` | yes, to admins | only for admins: list, toast; invalidates `['admin','role-requests']` and the statistics |
| `role_request:updated` | no | only for admins: a decided request leaves the live list; same invalidation |

### Connection, duplicates, reconnection

- Network loss: the client library retries (1 s up to 15 s, randomized). Closed or refused by the Engine: the library
  does not retry, `connection.ts` does, with the same delays. `unauthorized`: no retry, the session ends as on a REST 401.
- The Engine's `id` is the identity: a notification is one row and one toast however often it arrives.
- Socket.IO does not repeat missed events. After a reconnection the lists of notifications, transits, `['me']` and role
  requests are invalidated, without toasts. While `GET /notifications` is 501, notifications missed during an
  interruption **stay invisible** (they are in the database).
- An interruption is mentioned only after 10 s, only in the panel and on the page.

### While `/notifications*` is 501

The bell and the page show what arrived since the page was opened (memory only, gone after a reload) and say that the
history is not available. The number counts items not looked at yet and is called "novo", not "nepročitano"; there are no
"Označi kao pročitano" actions. Once the routes work, the history, unread count and read actions appear without changes.

The payload of `new_transit` has no trail name and no crossing date: the name comes from the trail (cache or
`GET /trails/{id}`), the date is not shown.

### Simulation (development only)

`npm run dev:simulation` (stop `npm run dev` first: same port, and Vite allows one server per project). A labelled panel sends
every documented event, duplicates, a broken payload, an interruption and a return, and switches `/notifications` between
working and 501. REST and login still use the real Engine; only live events and `/notifications*` are played
(`src/dev/simulation.ts`). Administrator events need an administrator's session. Not in production builds (checked).

### Verification (2026-12-15)

- `tsc -b`, lint, build: pass. Vitest: 270 tests in 15 files (45 new: connection, payloads, the whole flow).
- **Real Engine**, two accounts in two browsers: the author records a crossing in the interface → the hiker gets the toast,
  the bell and the row without a refresh; the author gets nothing; an open trail page reloads its transits once; logout
  closes the connection; the Engine stopped for 16 s → quiet note, one new connection, the next event arrives once.
- **Only simulated or mocked**: storm warnings, role decisions, history, read state. Admin requests: verified for real in phase 8.
- 1440, 1280, 768, 390 and 320 px: no horizontal overflow, also with a long trail name.

## Phase 8: administration and reports (2026-12-15)

### Routes (all under `RequireRole admin`, inside `app/layouts/AdminLayout.tsx`)

| Route | Page | API (API.md §5) |
|---|---|---|
| `/admin` | `OverviewPage`: four totals, requests that wait, best rated authors | `GET /admin/stats`, `/admin/role-requests`, `/authors/top` |
| `/admin/korisnici` | `UsersPage`: `?q=`, `?uloga=`, `?strana=`, all applied by the Engine | `GET /admin/users`, `DELETE /admin/users/{id}` |
| `/admin/zahtevi` | `RoleRequestsPage`: `?stanje=approved\|rejected`, `?strana=` | `GET /admin/role-requests`, `POST …/approve`, `POST …/reject` |
| `/admin/izvestaji` | `ReportsPage` | `POST /admin/reports`, `GET …/{id}`, `GET …/{id}/download` |

One list of links: tab bar on phones, a row from 768 px, a side menu from 1024. "Administracija" is in the account menu, for
administrators only. On these pages the footer and the header's "Objavi stazu" are left out.

### How it works (`features/admin/`)

- `api.ts` (routes, or their stand-in in the simulation), `queries.ts`, `mutations.ts`, `cache.ts`, dialogs, tags.
- **Deleting a user**: dialog names the account and what goes with it (MODEL.md CASCADE). The own account has no button (API.md: 403);
  other administrators do, the contract has no rule about them. Addresses and birth dates are not shown.
- **Decisions**: approve after a confirmation, reject with a required reason (trimmed). The request leaves the pending list on the
  Engine's answer; requests, users and totals are read again. 404/409 → "već odlučeno" and a fresh list. No role is ever written on the client.
- **Live**: the phase 7 socket. `role_request:created` refreshes list, count and toast; `role_request:updated` also closes a dialog
  about the same request. While the list is 501, requests that arrived live are shown without actions.
- **Report**: asked every 1.5 s while `pending` and the page is open, every 10 s after two minutes; stops on done, failed or an error.
  The download goes through the API client (Bearer header, nothing in the address), is checked for `%PDF-`, and the object URL is
  revoked. The id is kept in the query cache: it survives navigation, not a reload or logout. "Zatražen" is the browser's time.
- **403** from an administrator's route reads `/auth/me` again, and the guard closes the pages if the role is gone.

### Simulation

`npm run dev:simulation` now also plays `/admin/*` (`src/dev/simulatedAdmin.ts`, in memory). The panel adds "Novi zahtev", "Drugi admin
odobrava", and choices for reading (works, empty, 403, 500, 501, network), changes (also 404, 409) and the end of a report
(done, failed, not a PDF, always pending). The PDF says "DEMONSTRACIJA". A real administrator's login is still needed. Not in builds (checked).

### Verification (2026-12-15)

- `tsc -b`, lint, build: pass. Vitest: 307 tests in 16 files (37 new in `features/admin/admin.test.tsx`).
- **Real Engine**, seeded dev administrator (docs/PLAN.md) and the dev hiker: login; all four pages with their 501 states; the hiker sent a
  request in the interface (201) → the administrator got it once, without a refresh (list, count, toast, one socket); logout, then the
  revoked token leads to login. Guest, hiker and author are kept out of all four pages without a single `/admin` call; the Engine
  answers 403 (401 without a token) even when the role is faked in the browser. The test request was deleted.
- **Only simulated or mocked**, because the routes are 501: totals, user list and deletion, approval, rejection, lists by state, decisions of
  another administrator, the whole report including the download.
- 1440, 1280, 768, 390 and 320 px: no horizontal overflow, also with very long names, emails and reasons.

### Open

- The contract does not say whether an administrator may delete another one, what `search` matches, or which `status` values the list of requests
  accepts besides `pending` (the client sends `approved` and `rejected`). Confirm with the backend.

## Phase 9A: visual and UX audit (2026-12-15)

Method: every page in a real browser as visitor, hiker, author and administrator, screenshots before and after each group at 1920, 1440,
1280, 1024, 768, 390 and 320 px. `/admin/*` and notifications only in the labelled simulation (the Engine answers 501).

| Group | Found and changed |
|---|---|
| A public | heading jump on `/staze` (h2 "Pronađene staze", sr-only); doubled hairline above the filters; texts that explained the layout rewritten; on phones the main trail action has its own row; `AltitudeRuler` says it is not a profile; "Sačuvaj ocenu" is secondary |
| B auth, personal | footer at the bottom of short pages; 403 in plain words, and a hiker is offered "Postani autor" instead of a dead end; no "404"/"403" labels; registration says all fields are required; `/pracene` shows the list first on phones; row actions after the figures |
| C author | **bug**: pressing a button in a form blurred the field, its error moved the button and the first click was lost (`Button`, `keepFieldFocus`); **bug**: the section list stayed on an old section after a jump to the top (`useCurrentSection`); same meta rows in "Moje staze" |
| D notifications, weather | one severe weather note per kind with all its days; opening the bell or `/obavestenja` dismisses toasts, which covered the same news |
| E administration | role tag only for authors and administrators; state tag removed from lists filtered by state; emails break at "@", wider name column; grammar of the "još nije dostupna" notes |
| F shared | "Moji prelasci" in the header leads members to the journal; member footer with the same terms as the account menu; no link twice in the phone menu |

Checks: `tsc -b`, lint, build pass; Vitest 310 tests in 16 files (3 new); no simulation text in `dist`. Production build against the real
Engine: 22 page visits by role, no page or console errors, only the known 501s; favourite on/off, edit and delete of a crossing, filter;
guest, hiker and author kept out of `/admin`. Own in-page checks (no axe-core, not added): one h1, heading order, names, alt text, contrast,
target size, overflow: nothing open. Keyboard: 10 page walks, every stop visible and uncovered; dialogs, bell, account and phone menu keep
and return focus; reduced motion stops all transitions; 200 % zoom. This is not a full WCAG 2.2 AA audit: no screen reader was used.

Open (visual): the same forest photo on login, registration and the home page (only two local photographs); date inputs follow the browser's
language; "Popularne" leads to the best rated trails until `/trails/popular` works; a toast can cover the end of a list for a few seconds.

## Phase 9B: technical audit and integration (2026-12-15)

Results live in their own files: [SPEC_COMPLIANCE.md](SPEC_COMPLIANCE.md) (matrix), [INTEGRATION_STATUS.md](INTEGRATION_STATUS.md) (endpoints, events,
blockers, tasks, retest), [DEMO_CHECKLIST.md](DEMO_CHECKLIST.md), [README.md](README.md) (rewritten).

Method: production build in Playwright against a separate Engine (code of `origin/feature/luka-admin-role-decisions`, not merged), its own
database and Redis index, fake forecast and image hosts. All of it was removed afterwards; the development data was not touched.

| Severity | Found | Fix |
|---|---|---|
| High | when the browser reports no network, TanStack Query paused everything: a favourite looked saved though nothing was sent, pages stayed on the skeleton. A local Engine without WiFi would be hit too | `networkMode: 'always'`, `refetchOnReconnect` (`app/queryClient.ts`) |
| Medium | a late answer of `useSaveTrail` could enter the next user's cache | `sessionGuard` |
| Medium | a 2xx answer that is not JSON, or a connection lost in the middle of it, was not an `ApiError` | `api/client.ts` |
| Medium | a failed background refresh replaced loaded data with an error | `QueryState`, `useTrailSearch` |
| Medium | no Docker image of the client | `Dockerfile`, `nginx.conf`, `.dockerignore` |
| Low | guests downloaded Sonner and the form libraries | Sonner only for signed-in users; `lib/lazyForm.ts` for the crossing and comment forms |

Nothing critical was found. Main JavaScript: 525.86 kB (163.05 gzip) before, 492.99 kB (153.75 gzip) after; the size warning is gone.
`npm audit`: 0. Own in-page checks on 24 pages at 1920, 1440, 1280, 768, 390 and 320 px: nothing open. No axe-core and no screen reader, so this is
not a claim of WCAG compliance.

## Verification (2026-12-15)

After the "Outdoor Editorial" redesign: `npx tsc -b`, `npm run lint`, `npm run build`: pass.
Playwright CLI at 1440×900, 1280×800, 390×844 and 320 (screenshot script `.prototype-shots/shoot.sh`):
no horizontal overflow, 1 `h1`, no heading jumps, no unlabeled fields, no missing `alt`,
no console errors, form validation and focus-first-error work. Web Design Guidelines audit done
and fixes applied. Screenshots: `frontend/.prototype-shots/` (gitignored).
Taste Skill gate scripts not run (built for marketing pages; would write `.taste-skill/`).

Component extraction (2026-12-15): element-by-element dump of position, size and computed styles
before/after (`.prototype-shots/dump.sh`): 0 differences in 1006 elements at 1440 and 965 at 390.
Viewport screenshots at 1440, 1280 and 390 byte-identical; full-page shots differ only in
antialiasing noise (≤ 409 scattered pixels, max channel difference 10/255).

## Known issues / open

- `.env.example` is missing: the agent may not write `.env*` files. Its contents are in README.md; create it by hand.
- A fresh database has no trails: run `npm run demo:seed`. Local accounts: `scripts/demo-data/accounts.local` (ignored by Git).
- Date input format follows the browser's locale.
- Photos are CC BY-SA 4.0 (credits in the footer via `photoCredits`).
- Not tried: a second physical computer, HTTPS, a real Cloudinary account, a screen reader.

## Git

Branch `feature/nemanja-frontend`, pushed: `c249c2a` = phase 1 + plan, `d8083db` = phase 2. Commits: `0236975` = prototype +
redesign + docs; `e8171a8` = design-system finalization and component extraction.
`../.claude/skills/` and `../skills-lock.json` are excluded locally
via `.git/info/exclude` (frontend tooling, not shared with the team). Do not commit or push without
permission.

## Remaining tasks

1. Open the PR for phases 6 to 9: `feature/nemanja-frontend` → `main`.
2. Retest after each backend merge: INTEGRATION_STATUS.md, "How to retest". Then update the status in SPEC_COMPLIANCE.md.
3. Give Luka the `client` service for Compose (build argument and port are in INTEGRATION_STATUS.md).
4. Decisions to confirm: phase 3, phase 4, and "Differences and gaps in the contract" in INTEGRATION_STATUS.md.
