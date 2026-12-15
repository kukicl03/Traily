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
| Phase 2: authentication and authorization | done 2026-12-15, uncommitted (awaiting approval) |
| Phases 3–9 | not started; next: phase 3 (homepage and trail discovery integration) |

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
| Real-time contract | `src/realtime/events.ts` | Typed `ServerToClientEvents` from API.md §8 (`notification`, `role_request:created`, `role_request:updated`); no socket yet (phase 7). |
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

## Backend status relevant to the UI (checked in `backend/app/api/*.py`)

Working: auth (register/login/logout/me), `/users/me` + password, trails list/detail/CRUD,
rating, favorites, comments, `/authors/{id}`, transits + record, follow, weather.
**501 stubs**: `POST /uploads/images`, role requests, `GET /trails/popular`, `GET /authors/top`,
all `/notifications`, all `/admin/*`. No refresh token (JWT 60 min). AGENTS.md "Status" is stale.
Socket.IO connect works (rooms `user:<id>`, `admins`); `new_transit` notifications are emitted;
`workers/storm_worker.py` is still a stub, so no `storm_warning` yet. Role is read from the DB,
not the JWT: after `role_decision` refetch `/auth/me`, no re-login. Blocker strategy:
IMPLEMENTATION_PLAN.md §1.

## Pages and routes

Router: `/` = the prototype home page, `/prijava`, `/registracija`, `/staze/nova` and `/admin`
(placeholders behind guards), `*` = 404 (phase 2 routes above). Home sections (`npm run dev` in `frontend/`),
sections: `#vrh` hero (search + difficulty chips feed the register), `#popularne`, `#pretraga` (trail register + filters), `#staza-12` (trail detail + weather
states), `#prelasci` (transit form). Header/footer links to other pages are placeholders.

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

- `.env.example` missing (see Environment); without `.env` every API call shows the config error.
- Header main nav and tab bar still point at home anchors (`/#staze`, `/#popularne`, `/#autori`,
  `/#prelasci`); `#autori` does not exist on the home page yet and "Moji prelasci" is shown to
  guests (phase 3–4 replace them with real routes).
- `/staze/nova` and `/admin` are placeholders (phases 5 and 8); no profile, journal or role-request
  pages yet, so the account menu offers only logout (and Administracija for admins).
- Author/admin behaviour verified only with MSW (see phase 2 verification).
- Dialog, pagination and toast have no real consumer yet.
- Filters not in URL (phase 3).
- After the role changes (admin decision) the client refetches `/auth/me` only on the next
  session check; the realtime refetch comes with phase 7.
- No PR yet: GitHub CLI is not installed and the GitHub connector failed to authenticate. Open it
  from https://github.com/kukicl03/Traily/pull/new/feature/nemanja-frontend (body draft:
  `.prototype-shots/PR_BODY.md`, local only).
- Date input format follows browser locale (Playwright showed en-US).
- Photos are CC BY-SA 4.0 (credits in footer via `photoCredits`).

## Git

Branch `feature/nemanja-frontend`, one commit ahead of origin (`c249c2a`, not pushed). Commits: `0236975` = prototype +
redesign + docs; `e8171a8` = design-system finalization and component extraction.
Phase 1 and the plan committed as `c249c2a` (not pushed). Uncommitted: all of phase 2. `../.claude/skills/` and `../skills-lock.json` are excluded locally
via `.git/info/exclude` (frontend tooling, not shared with the team). Do not commit or push without
permission.

## Remaining tasks

1. Commit phase 2 (with permission); push and open the PR to `main` when asked.
2. Phases 1–9 from [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) §13, in order
   1 → 2 → (3, 4) → 5 → 6 → 7 → 8 → 9.
3. Known issues above (URL filters → phase 3, nav anchors → phases 3–4, date format).
4. Open decision before phase 3: popular trails / top authors while the routes return 501
   (neutral panel by default, or a labelled `GET /trails?sort=rating` stand-in). Token in
   `localStorage` and the new dependencies (plan §2) were accepted with the plan.

## Backend integration blockers (unchanged by phase 1)

501 stubs: `POST /uploads/images`, `/role-requests*`, `GET /trails/popular`, `GET /authors/top`,
`/notifications*`, all `/admin/*`; `workers/storm_worker.py` is a stub (no `storm_warning`).
The client handles them with `isNotImplemented` → `NotAvailable` panel. Contract gaps (reported,
not worked around): no unread-count route without the list, no single-transit route, report id
type unspecified (typed `string | number`).

## Next step

**Phase 3: homepage and trail discovery integration** (IMPLEMENTATION_PLAN.md §13): replace
`src/prototype/` data on the home page with `GET /trails` (+ mountain ranges), the trail register
with filters in the URL, popular trails / top authors per the open 501 decision, real nav targets
for "Staze" / "Popularne" / "Autori". Keep the approved home composition; compare before/after.
