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
| Real app (routing, API client, auth, features) | not started |

## Skills (exact names)

`design-taste-frontend` · `frontend-design:frontend-design` · `vercel-react-best-practices` ·
`web-design-guidelines` · `playwright-cli` (CLI command `playwright-cli`, v0.1.26, global npm) ·
`find-skills` · Context7 connector tools `resolve-library-id` / `query-docs`
(Context7 *plugin* needs OAuth via `/mcp`; the connector works). Project skills live in
`../.claude/skills/` and load only when the session runs in `Traily/`.

## Stack (installed)

React 19.3, TypeScript 7.0, Vite 8.4, Tailwind 4.3 (`@tailwindcss/vite`, tokens in
`src/index.css` `@theme`, defaults cleared), lucide-react, `@fontsource-variable/fraunces`,
`@fontsource-variable/manrope`, oxlint. Agreed but **not yet installed**: TanStack Query,
React Router, socket.io-client 4.x, React Hook Form + Zod.

## Architecture decisions

- Planned layout: `src/api` (fetch wrapper, Bearer, ApiError, global 401), `src/types` (API.md §2),
  `src/i18n` (enum labels, error mapping by `code`), `src/auth`, `src/realtime`, `src/features/*`,
  `src/components`, `src/pages`. Exists now: `types/api.ts`, `i18n/labels.ts`, `lib/format.ts`,
  `components/{ui,layout,trail,weather}`.
- `src/prototype/` (mockData, filters, sections) and `public/prototype/photos/` are **temporary**:
  delete when API integration starts. Reusable components stay.
- Never show raw server `message` (mixed English/Serbian); map by `code` + field.
- No runtime requests to third-party hosts (fonts self-hosted, photos local, no map tiles).
- URLs from `VITE_API_URL`; dev port 5173 must match backend `CLIENT_URL`.

## Backend status relevant to the UI (checked in `backend/app/api/*.py`)

Working: auth (register/login/logout/me), `/users/me` + password, trails list/detail/CRUD,
rating, favorites, comments, `/authors/{id}`, transits + record, follow, weather.
**501 stubs**: `POST /uploads/images`, role requests, `GET /trails/popular`, `GET /authors/top`,
all `/notifications`, all `/admin/*`. No refresh token (JWT 60 min). AGENTS.md "Status" is stale.

## Pages and routes

No router yet. One prototype page at `http://localhost:5173/` (`npm run dev` in `frontend/`),
sections: `#vrh` hero (search + difficulty chips feed the register), `#popularne`, `#pretraga` (trail register + filters), `#staza-12` (trail detail + weather
states), `#prelasci` (transit form). Header/footer links to other pages are placeholders.

## Verification (2026-12-15)

After the "Outdoor Editorial" redesign: `npx tsc -b`, `npm run lint`, `npm run build`: pass.
Playwright CLI at 1440×900, 1280×800, 390×844 and 320 (screenshot script `.prototype-shots/shoot.sh`):
no horizontal overflow, 1 `h1`, no heading jumps, no unlabeled fields, no missing `alt`,
no console errors, form validation and focus-first-error work. Web Design Guidelines audit done
and fixes applied. Screenshots: `frontend/.prototype-shots/` (gitignored).
Taste Skill gate scripts not run (built for marketing pages; would write `.taste-skill/`).

## Known issues / open

- Filters not in URL; mobile menu has no focus trap (do in real implementation).
- Date input format follows browser locale (Playwright showed en-US).
- Photos are CC BY-SA 4.0 (credits in footer via `photoCredits`).

## Git

Branch `feature/nemanja-frontend` (from up-to-date `main`). Nothing committed. Uncommitted:
modified `../.gitignore` (pre-existing); untracked `../.claude/skills/`, `../skills-lock.json`,
and all of `frontend/` except `README.md`. Do not commit or push without permission.

## Next step

Phase 1 of the real app: install React Router,
TanStack Query (check versions with Context7), add `src/api/client.ts` (base URL from
`VITE_API_URL`, Bearer token, `ApiError` from API.md §1, 401 → logout), `.env.example` with
`VITE_API_URL`, router with layout (reuse `SiteHeader`, `SiteFooter`, `MobileTabBar`), and
replace prototype sections with routed pages fed by the API.
