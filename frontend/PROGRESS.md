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
| Real app (routing, API client, auth, features) | not started |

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
`@fontsource-variable/manrope`, oxlint. Agreed but **not yet installed**: TanStack Query,
React Router, socket.io-client 4.x, React Hook Form + Zod.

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

Component extraction (2026-12-15): element-by-element dump of position, size and computed styles
before/after (`.prototype-shots/dump.sh`): 0 differences in 1006 elements at 1440 and 965 at 390.
Viewport screenshots at 1440, 1280 and 390 byte-identical; full-page shots differ only in
antialiasing noise (≤ 409 scattered pixels, max channel difference 10/255).

## Known issues / open

- Filters not in URL; mobile menu has no focus trap (do in real implementation).
- No PR yet: GitHub CLI is not installed and the GitHub connector failed to authenticate. Open it
  from https://github.com/kukicl03/Traily/pull/new/feature/nemanja-frontend (body draft:
  `.prototype-shots/PR_BODY.md`, local only).
- Date input format follows browser locale (Playwright showed en-US).
- Photos are CC BY-SA 4.0 (credits in footer via `photoCredits`).

## Git

Branch `feature/nemanja-frontend`, pushed. Commit `0236975` = prototype + redesign + docs.
Uncommitted since then: design-system finalization and component extraction (DESIGN.md,
CLAUDE.md, PROGRESS.md, `src/`). `../.claude/skills/` and `../skills-lock.json` are excluded locally
via `.git/info/exclude` (frontend tooling, not shared with the team). Do not commit or push without
permission.

## Remaining tasks

1. Commit the design-system finalization; open the PR to `main`.
2. Phase 1 (below), then auth, trails, transits/comments, Socket.IO + notifications, admin,
   Docker (phases in the plan: SPEC/API order).
3. Known issues above (URL filters, focus trap, date format).

## Next step

Phase 1 of the real app: install React Router,
TanStack Query (check versions with Context7), add `src/api/client.ts` (base URL from
`VITE_API_URL`, Bearer token, `ApiError` from API.md §1, 401 → logout), `.env.example` with
`VITE_API_URL`, router with layout (reuse `SiteHeader`, `SiteFooter`, `MobileTabBar`), and
replace prototype sections with routed pages fed by the API.
