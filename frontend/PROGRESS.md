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
| Phase 1: application foundation (IMPLEMENTATION_PLAN.md §13) | done 2026-12-15, uncommitted |
| Phases 2–9 | not started; next: phase 2 (authentication and authorization) |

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

Router (phase 1): `/` = the prototype home page, `*` = 404. Home sections (`npm run dev` in `frontend/`),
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
- Header/footer/tab-bar links are still `#` anchors and the header shows the mock user (phase 2–3).
- Phase 1 components (dialog, states, pagination, toast) have no real consumer yet; first use in phase 2.
- Filters not in URL; mobile menu has no focus trap (do in real implementation).
- No PR yet: GitHub CLI is not installed and the GitHub connector failed to authenticate. Open it
  from https://github.com/kukicl03/Traily/pull/new/feature/nemanja-frontend (body draft:
  `.prototype-shots/PR_BODY.md`, local only).
- Date input format follows browser locale (Playwright showed en-US).
- Photos are CC BY-SA 4.0 (credits in footer via `photoCredits`).

## Git

Branch `feature/nemanja-frontend`, pushed and in sync with origin. Commits: `0236975` = prototype +
redesign + docs; `e8171a8` = design-system finalization and component extraction.
Uncommitted: `IMPLEMENTATION_PLAN.md`, this file, and all of phase 1 (2026-12-15). `../.claude/skills/` and `../skills-lock.json` are excluded locally
via `.git/info/exclude` (frontend tooling, not shared with the team). Do not commit or push without
permission.

## Remaining tasks

1. Commit the planning docs and phase 1 (with permission); open the PR to `main`.
2. Phases 1–9 from [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) §13, in order
   1 → 2 → (3, 4) → 5 → 6 → 7 → 8 → 9.
3. Known issues above (URL filters → phase 3, focus trap → phase 2, date format).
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

**Phase 2: authentication and authorization** (IMPLEMENTATION_PLAN.md §6, §13). `tokenStorage`
(localStorage + `exp`), `AuthProvider` (`['me']` query, `setAccessTokenProvider`, subscribe to
`onSessionExpired`, expiry timer, logout → `POST /auth/logout` + `queryClient.clear()`), guards
(`RequireAuth`, `RequireRole`, `RedirectIfAuthed`), `permissions.ts`, `/prijava` and `/registracija`
(split layout, RHF + Zod, 401 remaining attempts, 423 countdown, auto-login after register),
header account menu with the real user, mobile menu focus trap. Run Taste + Frontend Design first
for the auth pages; test with RTL + MSW and Playwright against the real Engine (`flask seed`).
