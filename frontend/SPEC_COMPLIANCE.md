# Compliance with the specification

Checked 2026-12-15 (phase 9B) against [`docs/SPEC.md`](../docs/SPEC.md) and [`docs/API.md`](../docs/API.md).
`docs/spec.pdf`, the original of SPEC.md, is not in the repository, so the two could not be compared.

## How to read it

| Status | Meaning |
|---|---|
| **VERIFIED** | Used in a real browser with the production build and the real Engine, PostgreSQL and Redis |
| **VERIFIED †** | The same, but only with the Engine code of `origin/feature/luka-admin-role-decisions` (`46109d0`). On `main` the routes still answer 501 |
| **MOCK VERIFIED** | Some part that matters was a stand-in: a mocked API in tests, or a fake image storage |
| **IMPLEMENTED BUT UNVERIFIED** | Built, not tried under the real conditions |
| **BACKEND BLOCKED** | The client is ready and passes tests against a mocked API; the route answers 501 or the event is never sent |
| **MISSING** | Required from the client and not built |
| **NOT FRONTEND RESPONSIBILITY** | Engine, worker, database or shared Docker work |

Tests (`src/`): **A** `auth/auth.test.tsx` · **S** `pages/TrailsPage.test.tsx`, `features/trails/filters.test.ts` · **T** `pages/TrailPage.test.tsx` ·
**W** `pages/authorTrails.test.tsx`, `features/trail-form/schema.test.ts` · **M** `pages/member.test.tsx` · **N** `features/notifications/notifications.test.tsx` ·
**C** `realtime/*.test.ts` · **X** `features/admin/admin.test.tsx` · **H** `pages/HomePage.test.tsx` · **O** `app/offline.test.tsx` · **P** `api/client.test.ts`.

Owners are those of `.github/CODEOWNERS`: Luka (accounts, admin, email, Docker), Marko (trails, authors, cache, report), Milan (crossings, weather, notifications, storms), Nemanja (client).

## Summary

67 requirements, 56 of them with work in the client.

| Status | Number | IDs |
|---|---|---|
| VERIFIED | 39 | all others |
| VERIFIED † | 3 | 3.7, 3.8, 3.11 |
| MOCK VERIFIED | 4 | 3.13, 4.4, 5.2, 8.2 |
| IMPLEMENTED BUT UNVERIFIED | 1 | 1.7 |
| BACKEND BLOCKED | 9 | 3.5, 3.6, 6.4, 7.7, 7.8, 10.1, 10.2, 11.1, 11.2 |
| MISSING | 0 | – |
| NOT FRONTEND RESPONSIBILITY | 11 | 1.4, 1.6, 1.10, 1.12, 3.9, 7.6, 7.9, 8.3, 10.3, 11.3, 12.1 |

## Architecture and technical rules (SPEC §1, §2, §4, §5)

| ID | Requirement | Client | Route or component | Endpoint or event | Status | Checked with the real Engine | Tests | Remaining | Owner |
|---|---|---|---|---|---|---|---|---|---|
| 1.1 | Separate React application, built with Vite | React 19, TypeScript, Vite 8 | whole `frontend/` | – | VERIFIED | production build in use | all | – | Nemanja |
| 1.2 | Client talks to the Engine only, over REST | one API client | `src/api/client.ts` | `/api/*` | VERIFIED | hosts contacted: client, Engine, photo host | P | – | Nemanja |
| 1.3 | WebSocket for real-time events | one Socket.IO connection per signed-in user | `src/realtime/`, `features/notifications/NotificationSync.tsx` | Socket.IO, token in `auth` | VERIFIED | events received; Engine stopped and started again, connection came back by itself | C, N | – | Nemanja |
| 1.4 | Flask Engine, relational database through an ORM, Redis | – | – | – | NOT FRONTEND RESPONSIBILITY | – | – | – | Luka, Marko, Milan |
| 1.5 | Client runs in its own Docker container | nginx image with SPA fallback and CSP | `Dockerfile`, `nginx.conf` | – | VERIFIED | image built and used with the Engine: login, direct address, reload, WebSocket | – | add it to the team's Compose file | Nemanja |
| 1.6 | All components in Docker | – | – | – | NOT FRONTEND RESPONSIBILITY | – | – | no Engine Dockerfile and no full Compose file in the repository | Luka |
| 1.7 | Runs on several computers | all addresses come from `VITE_API_URL` | `src/config/env.ts` | – | IMPLEMENTED BUT UNVERIFIED | through the LAN address, but client, Engine and browser were on one computer | P | try it with a second computer | Nemanja, Luka |
| 1.8 | Validation on the client | Zod schemas with the limits of MODEL.md | all forms | – | VERIFIED | empty and invalid forms refused before a request | A, W, M | – | Nemanja |
| 1.9 | Validation on the server, shown to the user | field errors mapped to Serbian | `src/i18n/errors.ts` | `VALIDATION_ERROR` | VERIFIED | 400 and 409 answers shown on the field | A, W, M | – | Nemanja, Engine owners |
| 1.10 | Passwords hashed, no SQLite, virtual environment, CORS limited to the client | – | – | – | NOT FRONTEND RESPONSIBILITY | CORS refused another origin | – | – | Luka |
| 1.11 | Prepared test data for the defense | demo data written through the API | `scripts/demo-data/` | several | VERIFIED | seeded into an empty database | – | seed the database used at the defense | Nemanja |
| 1.12 | Public deployment (optional) | static build | – | – | NOT FRONTEND RESPONSIBILITY | – | – | team decision | team |

## Authentication (SPEC §3.1)

| ID | Requirement | Client | Route or component | Endpoint or event | Status | Checked with the real Engine | Tests | Remaining | Owner |
|---|---|---|---|---|---|---|---|---|---|
| 2.1 | Login with email and password | form, safe return address | `/prijava` | `POST /auth/login` | VERIFIED | yes | A | – | Nemanja |
| 2.2 | JWT authentication | Bearer header, session restored on reload, expiry handled | `src/auth/` | `GET /auth/me` | VERIFIED | reload, revoked token, second tab | A, M | token lives 60 min, there is no refresh token | Nemanja |
| 2.3 | Block after 3 failed attempts | attempts left, then a countdown | `/prijava` | `423` from `POST /auth/login` | VERIFIED | 2 left, 1 left, 15:00 countdown | A | – | Nemanja |
| 2.4 | Logout puts the token on the blacklist | calls the Engine, clears all private data, also in other tabs | account menu | `POST /auth/logout` | VERIFIED | old token answers 401 | A, N, X | – | Nemanja |

## Users (SPEC §3.2)

| ID | Requirement | Client | Route or component | Endpoint or event | Status | Checked with the real Engine | Tests | Remaining | Owner |
|---|---|---|---|---|---|---|---|---|---|
| 3.1 | Registration with all eight fields | form, then automatic login | `/registracija` | `POST /auth/register` | VERIFIED | yes, also a taken email (409) | A | – | Nemanja |
| 3.2 | New users are hikers | no role is sent | `/registracija` | `POST /auth/register` | VERIFIED | yes | A | – | Nemanja |
| 3.3 | Pages and actions follow the role | guards and menus | `src/auth/guards.tsx` | – | VERIFIED | all 13 protected pages as a guest; hiker and author kept out | A, W, M, X | the Engine stays the real protection | Nemanja |
| 3.4 | Request for the author role | status, reason of a refusal, new request | `/postani-autor` | `POST /role-requests`, `GET /role-requests/me` | VERIFIED | yes | M | – | Nemanja |
| 3.5 | Administrator lists all users | search, role filter, pages | `/admin/korisnici` | `GET /admin/users` | BACKEND BLOCKED | 501 | X | route | Luka |
| 3.6 | Administrator deletes accounts | confirmation that names the account | `/admin/korisnici` | `DELETE /admin/users/{id}` | BACKEND BLOCKED | 501 | X | route; may an admin delete another admin? | Luka |
| 3.7 | Administrator approves or rejects a request | dialogs, lists by status | `/admin/zahtevi` | `GET /admin/role-requests`, `POST …/approve`, `POST …/reject` | VERIFIED † | approve, reject, second decision (409) | X | merge the branch, then retest on `main` | Luka |
| 3.8 | A rejection needs a reason | required, spaces do not count | `/admin/zahtevi` | `POST …/reject` | VERIFIED † | client and Engine both refuse an empty one | X | same | Luka |
| 3.9 | Email after the decision | – | – | – | NOT FRONTEND RESPONSIBILITY | worker exists on Luka's branch; sending was not tested | – | – | Luka |
| 3.10 | Administrator sees requests in real time | list, count, one toast | `/admin/zahtevi`, header | `role_request:created` | VERIFIED | arrives without a refresh | N, X | – | Nemanja |
| 3.11 | The decision reaches the applicant (API.md §8) | toast, role read again without a new login | everywhere | `notification` / `role_decision` | VERIFIED † | approve and reject | N, M | merge the branch | Luka |
| 3.12 | User edits all profile data | form with every field | `/profil` | `PUT /users/me` | VERIFIED | change visible in the header at once | M | – | Nemanja |
| 3.13 | Profile picture | picker with preview | `/profil` | `POST /uploads/images`, `PUT /users/me` | MOCK VERIFIED | Engine route was real, the storage behind it was fake | M | try with a real `CLOUDINARY_URL` | Nemanja, Luka |

## Trails (SPEC §3.3)

| ID | Requirement | Client | Route or component | Endpoint or event | Status | Checked with the real Engine | Tests | Remaining | Owner |
|---|---|---|---|---|---|---|---|---|---|
| 4.1 | Only authors publish trails | page and links only for that role | `/staze/nova` | `POST /trails` | VERIFIED | hiker gets 403 | W | the Engine also lets an administrator publish | Nemanja, Marko |
| 4.2 | All trail fields, with segments and tags | form in sections, preview | `/staze/nova` | `POST /trails`, `GET /mountain-ranges` | VERIFIED | yes | W | – | Nemanja |
| 4.3 | Coordinates of the summit are required | both checked, pair can be pasted | `/staze/nova` | `POST /trails` | VERIFIED | empty form refused | W | – | Nemanja |
| 4.4 | Trail picture | JPG, PNG, WebP up to 5 MB | `/staze/nova`, `/staze/:id/izmena` | `POST /uploads/images` | MOCK VERIFIED | Engine route was real, the storage behind it was fake | W | real `CLOUDINARY_URL`; SPEC does not say whether the picture is optional | Nemanja, Luka |
| 4.5 | Only the trail's author edits it | controls follow `can_edit` | `/staze/:id/izmena` | `PUT /trails/{id}` | VERIFIED | yes, another user is refused | W | – | Nemanja |
| 4.6 | Only the trail's author deletes it | confirmation | `/moje-staze`, `/staze/:id` | `DELETE /trails/{id}` | VERIFIED | yes | W | – | Nemanja |
| 4.7 | Other users find and read trails | search, filters, order, pages, all fields | `/`, `/staze`, `/staze/:id` | `GET /trails`, `GET /trails/{id}` | VERIFIED | yes | H, S, T | length filter works on loaded rows, the API has no parameter | Nemanja |
| 4.8 | Rating from 1 to 5 by other users | change and removal, not on the own trail | `/staze/:id` | `PUT`, `DELETE /trails/{id}/rating` | VERIFIED | 4, then 2, then removed | M | – | Nemanja |

## Crossings (SPEC §3.4)

| ID | Requirement | Client | Route or component | Endpoint or event | Status | Checked with the real Engine | Tests | Remaining | Owner |
|---|---|---|---|---|---|---|---|---|---|
| 5.1 | Record date, hours and minutes, distance, weather | dialog | `/staze/:id`, `/dnevnik` | `POST /trails/{id}/transits` | VERIFIED | yes, future date refused | M | – | Nemanja |
| 5.2 | Optional picture of a crossing | picker in the dialog | same | `POST /uploads/images` | MOCK VERIFIED | Engine route was real, the storage behind it was fake | M | real `CLOUDINARY_URL` | Nemanja, Luka |
| 5.3 | User sees, edits and deletes own entries | journal by month | `/dnevnik` | `GET /users/me/transits`, `PUT`, `DELETE /transits/{id}` | VERIFIED | yes | M | – | Nemanja |
| 5.4 | Crossings listed on the trail page | list with pages | `/staze/:id` | `GET /trails/{id}/transits` | VERIFIED | yes | T | – | Nemanja |
| 5.5 | Fastest crossing on the trail page | shown apart from the list | `/staze/:id` | field `record` | VERIFIED | 3 h 55 min took the record from 5 h 10 min | T | – | Nemanja |

## Favourites and following (SPEC §3.5)

| ID | Requirement | Client | Route or component | Endpoint or event | Status | Checked with the real Engine | Tests | Remaining | Owner |
|---|---|---|---|---|---|---|---|---|---|
| 6.1 | List of favourite trails | button and page | `/staze/:id`, `/omiljene` | `PUT`, `DELETE /trails/{id}/favorite`, `GET /users/me/favorites` | VERIFIED | yes, also after reload and offline | T, M, O | – | Nemanja |
| 6.2 | Follow a trail | button and page | `/staze/:id`, `/pracene` | `PUT`, `DELETE /trails/{id}/follow`, `GET /users/me/followed` | VERIFIED | yes | T, M | – | Nemanja |
| 6.3 | Followers hear about a new crossing in real time | toast, bell, list | everywhere, `/obavestenja` | `notification` / `new_transit` | VERIFIED | one notification, none for the person who recorded it | N, C | – | Nemanja |
| 6.4 | Notifications are kept (API.md §7) | history, read state | `/obavestenja`, bell | `GET /notifications`, `POST /notifications/{id}/read`, `POST /notifications/read-all` | BACKEND BLOCKED | 501; only events since the page was opened are shown, and the page says so | N | three routes | Milan |

## Conditions on the summit (SPEC §3.6)

The forecast source was a local stand-in so that failures could be caused on purpose; the Engine's cache and breaker were real.
The development Engine also returned a real Open-Meteo forecast.

| ID | Requirement | Client | Route or component | Endpoint or event | Status | Checked with the real Engine | Tests | Remaining | Owner |
|---|---|---|---|---|---|---|---|---|---|
| 7.1 | Temperature, wind, precipitation, visibility, next 3 days | weather panel | `/staze/:id` | `GET /trails/{id}/weather` | VERIFIED | yes | T | – | Nemanja |
| 7.2 | Only the Engine calls the weather API | no such call exists | – | – | VERIFIED | no browser request to Open-Meteo | T | – | Nemanja |
| 7.3 | Backup copy marked as possibly out of date | "Podaci možda nisu aktuelni" | `/staze/:id` | `status: stale` | VERIFIED | yes | T | – | Nemanja |
| 7.4 | Message when there is no forecast | message and "Proveri ponovo" | `/staze/:id` | `status: unavailable` | VERIFIED | yes, and recovery afterwards | T | – | Nemanja |
| 7.5 | Weather never breaks the rest of the page | separate request | `/staze/:id` | – | VERIFIED | page ready while the forecast waited for its timeout | T | – | Nemanja |
| 7.6 | Forecast cache, timeout and circuit breaker | – | – | – | NOT FRONTEND RESPONSIBILITY | open and half-open states observed | – | – | Milan |
| 7.7 | Severe weather warning in real time | toast with trail name and kind | everywhere | `notification` / `storm_warning` | BACKEND BLOCKED | never sent, `storm_worker.py` is a stub | N, C | worker | Milan |
| 7.8 | Warning seen at the next visit | row in the list | `/obavestenja` | `GET /notifications` | BACKEND BLOCKED | 501 | N | route and worker | Milan |
| 7.9 | Periodic check, thresholds, no duplicates | – | – | – | NOT FRONTEND RESPONSIBILITY | – | – | worker | Milan |

## Comments and author profile (SPEC §3.7, §3.8)

| ID | Requirement | Client | Route or component | Endpoint or event | Status | Checked with the real Engine | Tests | Remaining | Owner |
|---|---|---|---|---|---|---|---|---|---|
| 8.1 | Comment with title and text | form and list, own comment can be deleted | `/staze/:id` | `GET`, `POST /trails/{id}/comments`, `DELETE /comments/{id}` | VERIFIED | yes, HTML stays text | T, M | – | Nemanja |
| 8.2 | Optional picture of a comment | picker in the form | `/staze/:id` | `POST /uploads/images` | MOCK VERIFIED | Engine route was real, the storage behind it was fake | M | real `CLOUDINARY_URL` | Nemanja, Luka |
| 8.3 | Email to the trail's author | – | – | – | NOT FRONTEND RESPONSIBILITY | not sent: TODO in `comment_service.py` | – | email job | Marko, Luka |
| 9.1 | Author's data, joining date, number of trails, average rating, highest summit | profile page | `/autori/:id` | `GET /authors/{id}` | VERIFIED | yes, no email, address or birth date | M | – | Nemanja |
| 9.2 | All trails of the author | list with pages | `/autori/:id` | `GET /authors/{id}`, field `trails` | VERIFIED | yes | M | – | Nemanja |

## Reports, Redis, processes (SPEC §3.9 to §3.11)

| ID | Requirement | Client | Route or component | Endpoint or event | Status | Checked with the real Engine | Tests | Remaining | Owner |
|---|---|---|---|---|---|---|---|---|---|
| 10.1 | Administrator sees totals of users and trails | four figures | `/admin` | `GET /admin/stats` | BACKEND BLOCKED | 501, no invented numbers | X | route | Marko |
| 10.2 | Administrator generates the PDF report | request, waiting, checked download | `/admin/izvestaji` | `POST /admin/reports`, `GET /admin/reports/{id}`, `GET …/download` | BACKEND BLOCKED | 501 | X | three routes and `report_worker.py` | Marko |
| 10.3 | Contents of the PDF | – | – | – | NOT FRONTEND RESPONSIBILITY | – | – | worker | Marko |
| 11.1 | Most popular trails | home section; until the route works, a section with the best rated trails, named as such | `/` | `GET /trails/popular` | BACKEND BLOCKED | 501, the fallback works | H | route | Marko |
| 11.2 | Top authors | list on the overview | `/admin` | `GET /authors/top` | BACKEND BLOCKED | 501 | X | route | Marko |
| 11.3 | TTL and invalidation of caches | – | – | – | NOT FRONTEND RESPONSIBILITY | – | – | – | Marko, Milan |
| 12.1 | Separate processes for PDF, email and storms | – | – | – | NOT FRONTEND RESPONSIBILITY | email worker only on Luka's branch; report and storm workers are stubs | – | workers | Luka, Marko, Milan |
