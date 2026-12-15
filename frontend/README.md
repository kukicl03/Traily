# Traily client

React application for sharing hiking trails, logging crossings and reading summit forecasts. It talks only to the Engine, over
REST and Socket.IO. User-facing text is in Serbian.

| Document | Contents |
|---|---|
| [../docs/SPEC.md](../docs/SPEC.md), [../docs/API.md](../docs/API.md) | requirements, contract |
| [DESIGN.md](DESIGN.md) | design system |
| [SPEC_COMPLIANCE.md](SPEC_COMPLIANCE.md) | every requirement and how it was checked |
| [INTEGRATION_STATUS.md](INTEGRATION_STATUS.md) | what works with the Engine, what is blocked and by whom |
| [DEMO_CHECKLIST.md](DEMO_CHECKLIST.md) | walkthrough for the defense |
| [PROGRESS.md](PROGRESS.md) | history and decisions |

## Technologies

React 19, TypeScript, Vite 8, Tailwind CSS 4, React Router 8, TanStack Query 5, React Hook Form with Zod, socket.io-client 4, Sonner.
Tests: Vitest, Testing Library, MSW. Lint: oxlint.

## Structure

```
src/
  app/         router, providers, layouts, query client, toasts
  pages/       one file per route, loaded on demand
  features/    trails, trail, trail-form, transits, uploads, notifications, admin ...
  components/  shared UI (inventory in DESIGN.md)
  api/         fetch wrapper, ApiError, query keys
  auth/        session, guards, token storage
  realtime/    Socket.IO connection and event checks
  i18n/        enum labels and error messages in Serbian
  dev/         simulation, never part of a build
  test/        mocked API and helpers
```

Server data lives in TanStack Query. Socket events refresh the same cache. The role comes from `GET /auth/me`; guards only
hide pages, the Engine decides.

## Running it

Node.js 26 was used. The Engine must be running: see "Running the backend" in the [main README](../README.md), which starts Postgres and
Redis with `docker-compose.dev.yml`.

Create `frontend/.env` (ignored by Git):

```
VITE_API_URL=http://localhost:5000/api
VITE_ENABLE_QUERY_DEVTOOLS=false
```

| Variable | Meaning |
|---|---|
| `VITE_API_URL` | required; address of the Engine with `/api`, as the **browser** sees it |
| `VITE_ENABLE_QUERY_DEVTOOLS` | optional; `true` shows the TanStack Query panel in development |

Everything that starts with `VITE_` ends up in public JavaScript: never put a secret there.

```
npm install
npm run dev
```

Open `http://localhost:5173`. The Engine's `CLIENT_URL` must be exactly the address in the browser.

| Command | |
|---|---|
| `npm run dev` | development with the real Engine |
| `npm run dev:simulation` | the same, plus stand-ins for missing parts, see below |
| `npm test`, `npm run test:watch` | tests; they need no Engine |
| `npm run typecheck`, `npm run lint` | types, lint |
| `npm run build`, `npm run preview` | production build in `dist/`, and a look at it (port 4173, needs `CLIENT_URL` to match) |
| `npm run demo:seed`, `npm run demo:clear` | demo trails, written through the real API |

### Real API and simulation

`npm run dev` and every build use only the Engine. A route that answers 501 is shown as "još nije dostupna"; mock data never takes its place.

`npm run dev:simulation` adds a labelled panel that plays Socket.IO events, the notification history and the `/admin/*` routes from memory. Login and everything
else still use the Engine, and administration still needs a real administrator. The code is removed from builds.

### Accounts and data

- Administrator: `flask seed`, from `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env`.
- Hiker: register in the application. Author: send a request and let the administrator approve it.
- Trails: [scripts/demo-data/README.md](scripts/demo-data/README.md). Local passwords belong in `scripts/demo-data/accounts.local`, which Git ignores.

## Docker

```
docker build --build-arg VITE_API_URL=http://<engine-host>:5000/api -t traily-client .
docker run -p 5173:80 traily-client
```

`<engine-host>` is a name or IP that every visitor's computer can reach. It is fixed at build time. For other computers, open the client at
`http://<client-host>:5173` and set the Engine's `CLIENT_URL` to that address. In development, `npm run dev -- --host` opens the server to the network.

The image serves the application with nginx: fallback for addresses such as `/staze/12`, long caching of hashed files, security headers.
The project has no Compose file for the whole system yet.

## Known blockers

The Engine still answers 501 for `/trails/popular`, `/authors/top`, `/notifications*` and most of `/admin/*`, and no storm warnings are sent.
Owners, exact routes and retest steps: [INTEGRATION_STATUS.md](INTEGRATION_STATUS.md).
