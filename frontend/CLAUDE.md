# CLAUDE.md – frontend

Instructions for Claude Code when working in `frontend/` (owner: @nemanjavuksa).
Team-wide rules live in the root `AGENTS.md`, imported here; they still apply. If this file
and `AGENTS.md` or `docs/SPEC.md` disagree, the spec wins, then `AGENTS.md`.

@../AGENTS.md

## Sources of truth

- `docs/SPEC.md`: requirements (Serbian). Read the relevant section before building a feature.
- `docs/API.md`: the API contract. Routes, JSON shapes, error codes, Socket.IO events and the
  Serbian enum labels (section 9) come from here.
- `docs/MODEL.md`: data model and field limits (mirror them in client-side validation).
- `frontend/DESIGN.md`: the adopted design system ("Outdoor Editorial"): tokens, type, components, states.
  Every page follows it; change it there first.

## Stack

Vite + React + TypeScript, Tailwind CSS, TanStack Query, React Router, socket.io-client 4.x,
React Hook Form + Zod. Check versions and APIs with Context7 before using them.

## Skills and tools workflow

| Step | Tool | Use it to |
|---|---|---|
| Visual direction | `design-taste-frontend` (Taste Skill) | set the look, layout and tone before building a new page or restyling one |
| UI implementation | `frontend-design:frontend-design` | build polished, intentional components and pages |
| Library docs | Context7 (`resolve-library-id`, then `query-docs`) | get current, version-specific docs before writing code against any library |
| Architecture and performance | `vercel-react-best-practices` | structure components, data fetching and rendering; review for performance |
| UI/UX and accessibility audit | `web-design-guidelines` | audit finished pages and components |
| Browser verification | `playwright-cli` | open the running app in a real browser and check every finished feature |
| New capabilities | `find-skills` | only when a capability is genuinely missing; **never install anything without the user's approval** |

## Permanent rules

**Contract and backend**
- Follow `docs/SPEC.md` and `docs/API.md` exactly.
- Never invent API endpoints, query parameters or response properties. If something is missing,
  say so and ask; do not work around it with guesses.
- Work inside `frontend/`. Do not modify backend files (or `docs/`) without explicit permission,
  and preserve existing backend behaviour.
- Routes that still return `501 NOT_IMPLEMENTED` get a clear "Funkcija još nije dostupna" state,
  not a generic error.
- Take every host/URL from environment variables (`VITE_API_URL`); never hardcode `localhost`.

**Language**
- All user-facing text is in Serbian (Latin script). Code identifiers stay in English.
- Map enum values to the labels in API.md section 9 from one shared module.
- Do not show raw server `message`/`fields` text directly: map by `code` and field name to Serbian
  messages, with a generic Serbian fallback (server messages mix English and Serbian).

**Design system (mandatory)**
- `frontend/DESIGN.md` ("Outdoor Editorial", approved 2026-12-15) is binding for every page and
  component. The implemented home page is the visual reference. Read DESIGN.md before any UI task.
- Preserve the Outdoor Editorial identity:
  - Paper, Stone and Forest grounds with selective Lime;
  - Fraunces display with Manrope UI;
  - asymmetric layouts, hairlines instead of shadowed cards, and real photographs with no overlays;
  - subtle contour graphics.
- Never return to the old "Teren" direction, or to generic AI-generated patterns:
  - full-screen photo heroes with dark overlays;
  - identical rounded card grids or bento grids;
  - glassmorphism, gradients, decorative shadows or scattered animations;
  - all-caps eyebrows, fake statistics or SaaS template sections.
- Use only the tokens in `src/index.css` (`@theme`) and the shared components listed in DESIGN.md
  section 10. No raw hex values, no new ad-hoc sizes. If something is missing, add a token or
  extend a component, and document it in DESIGN.md in the same change.
- Workflow for every new interface:
  1. Taste Skill (`design-taste-frontend`) and Frontend Design (`frontend-design:frontend-design`)
     to plan the composition within DESIGN.md.
  2. Build it.
  3. `web-design-guidelines` audit.
  4. `playwright-cli` screenshots at 1440×900, 1280×800, 390×844 and 320, reviewed against the
     home page.
- Visual changes to approved pages need the user's approval. A refactor must leave them unchanged:
  compare element boxes and styles, or screenshots, before and after.

**UI quality**
- Build reusable components; no copy-pasted markup between pages.
- One consistent design system (shared tokens, spacing, typography) across all pages.
- Responsive layouts: mobile first, check narrow and wide viewports.
- Every data view handles loading, empty, error and success states.
- Accessible forms and navigation: labels tied to inputs, visible focus, keyboard support,
  errors announced and linked to their fields, semantic landmarks, sufficient contrast.
- Validate input on the client as well as relying on the server.
- Never use `dangerouslySetInnerHTML` with user content.

**Verification**
- Verify each implemented feature in a real browser with `playwright-cli`.
- Run `npm run lint` and `npm run build` (and type checks) when available, and report failures
  honestly.

**Git**
- Do not commit or push without the user's permission. Never commit to `main`; use a branch and a PR.
- Never commit `.env` files or credentials.

**Context hygiene**
- Do not read or search `node_modules/`, `dist/`, `build/`, `coverage/`, `.vite/`, caches,
  lockfiles or other generated files. Read files progressively, only when relevant.

## Commands (from `frontend/`, once initialized)

- install: `npm install`
- dev: `npm run dev` (port 5173, must match the backend's `CLIENT_URL`)
- lint: `npm run lint`
- build: `npm run build`
