# Integration status

State of 2026-12-15 (phase 9B). Requirement by requirement: [SPEC_COMPLIANCE.md](SPEC_COMPLIANCE.md).

**What "verified" means here.** Production build of the client in a real browser, against a separate copy of the real Engine with its own
PostgreSQL database and Redis index. The forecast source and the image storage were local stand-ins. The Engine code was
`origin/feature/luka-admin-role-decisions` (`46109d0`), which is `origin/main` (`ef8bb7a`) plus the decisions about the author role.
Rows marked **†** exist only on that branch; on `main` they answer 501.

## Verified endpoints

| Area | Routes |
|---|---|
| Accounts | `POST /auth/register`, `POST /auth/login` (also 401 and 423), `POST /auth/logout`, `GET /auth/me`, `PUT /users/me` |
| Author role | `POST /role-requests`, `GET /role-requests/me`, † `GET /admin/role-requests`, † `POST /admin/role-requests/{id}/approve`, † `POST /admin/role-requests/{id}/reject` |
| Trails | `GET /mountain-ranges`, `GET /trails`, `GET /trails/{id}`, `POST /trails`, `PUT /trails/{id}`, `DELETE /trails/{id}` |
| Around a trail | `PUT` and `DELETE` of `/rating`, `/favorite`, `/follow`; `GET` and `POST /trails/{id}/comments`, `DELETE /comments/{id}`; `GET /trails/{id}/weather` |
| Crossings | `GET` and `POST /trails/{id}/transits`, `GET /users/me/transits`, `PUT` and `DELETE /transits/{id}` |
| Lists, profiles | `GET /users/me/favorites`, `GET /users/me/followed`, `GET /authors/{id}` |
| Images | `POST /uploads/images` with a **fake storage**: 201, wrong type 400, too large 400. A real Cloudinary account was not used |

`PUT /users/me/password` works on the Engine, but the client has no screen for it (SPEC does not ask for one).

## Verified Socket.IO events

| Event | Checked |
|---|---|
| connection with the token in `auth` | one connection per signed-in user, none for guests, closed on logout |
| `notification`, `new_transit` | follower gets one toast and one row, the person who recorded the crossing gets nothing; also through the LAN address |
| `role_request:created` | administrator sees it without a refresh |
| † `role_request:updated` | request leaves the list |
| † `notification`, `role_decision` | approval opens the author pages without a new login, rejection shows the reason |
| Engine stopped and started again | the page says that live news are interrupted, then reconnects by itself without a reload; one row per later event |

`notification` / `storm_warning` was **never received from the Engine**: nothing sends it yet.

## Only with mocks or the simulation

List and deletion of users, totals, PDF report, history and read state of notifications, severe weather warnings, top authors,
popular trails from their own route. They pass automated tests against an API mocked in the shapes of `docs/API.md`; this does not
prove that they work with the future routes.

## Blockers

| Feature | Endpoint, event or file | Now | Owner | Behaviour of the client until then |
|---|---|---|---|---|
| Decisions about the author role on `main` | `GET /admin/role-requests`, `POST …/approve`, `POST …/reject` | 501; done on `feature/luka-admin-role-decisions`, not merged | Luka | requests that arrive live are shown without actions |
| List of users | `GET /admin/users` | 501 | Luka | "još nije dostupna" |
| Deleting a user | `DELETE /admin/users/{id}` | 501 | Luka | not reachable without the list |
| Totals | `GET /admin/stats` | 501 | Marko | "još nije dostupna", no invented numbers |
| PDF report | `POST /admin/reports`, `GET /admin/reports/{id}`, `GET /admin/reports/{id}/download`, `workers/report_worker.py` | 501, worker is a stub | Marko | no file is offered |
| Top authors | `GET /authors/top` | 501 | Marko | "još nije dostupna" |
| Popular trails | `GET /trails/popular` | 501 | Marko | "Najbolje ocenjene staze" from `GET /trails?sort=rating` |
| Email to the trail's author about a comment | `comment_service.py` (TODO) | not sent | Marko, Luka | – |
| Notification history and unread count | `GET /notifications` | 501 | Milan | only what arrived since the page was opened, and the page says so |
| Read state | `POST /notifications/{id}/read`, `POST /notifications/read-all` | 501 | Milan | kept in memory of the tab |
| Severe weather warnings | `workers/storm_worker.py`, `notification` / `storm_warning` | stub | Milan | nothing to show |
| Whole system in Docker | Engine Dockerfile, full Compose file | not in the repository | Luka | the client image is ready |

## Differences and gaps in the contract

1. `image_url` (trail, comment, crossing) and `profile_image_url` accept any text, `javascript:` included. The client never shows
   such a value, but the Engine should accept only `https` addresses of its own image storage. **Security, owners of those routes.**
2. An administrator may publish trails (`role_required(AUTHOR)` lets them through), while SPEC §3.3 says only authors.
3. SPEC lists "Slika staze" without "opciono"; API.md has `image_url` optional. The client follows API.md.
4. Approving answers 409 also when the applicant is no longer a hiker. The client can only say "već odlučeno".
5. `GET /trails` has no parameters for length, ascent, duration or tags, and the list items carry no tags.
6. Not written down: may an administrator delete another administrator, which fields `search` looks at in `GET /admin/users`, is
   `report_id` a number or text.
7. The Engine does not close the open sockets of a revoked token or a deleted user; the client closes its own.
8. `AGENTS.md`, section "Status", is out of date.

## Docker and configuration

- `VITE_API_URL` is written into the JavaScript at build time. It must be an address every visitor's **browser** can reach (host name or
  IP), not a Compose service name. Another address needs another build.
- The Engine's `CLIENT_URL` takes one origin and must be exactly the address in the browser's address bar, port included.
- `docker build --build-arg VITE_API_URL=http://<engine-host>:5000/api -t traily-client .` in `frontend/`; the container listens on 80.
  For Compose: a `client` service with that build argument and a port. `docker-compose*.yml` belongs to Luka and was not changed.
- Checked: build without the argument stops with a message; direct addresses and reload; missing asset is 404; WebSocket through the LAN
  address. **Not checked:** a second physical computer, HTTPS.
- The token is kept in `localStorage`, so any script on the page could read it. The image therefore sends a Content-Security-Policy that
  runs only the client's own scripts. `npm run dev` and other web servers do not send it.

## Tasks for the team

| Who | Task |
|---|---|
| Luka | merge `feature/luka-admin-role-decisions` (it has the migration `78a64e1db003`); `GET` and `DELETE /admin/users`; Engine Dockerfile and the full Compose file with the client; `CLOUDINARY_URL` and SMTP for the defense |
| Marko | `/admin/stats`, `/admin/reports*` with the worker, `/authors/top`, `/trails/popular`, email about a comment |
| Milan | `/notifications*`, `storm_worker.py` |
| Owners of the routes | accept only safe image addresses (point 1) |
| Nemanja | retest below after each merge; try a second computer |

## How to retest

The client needs no change when a route starts working, provided it follows `docs/API.md`. Use disposable accounts for deletions.

1. Update the branch, `flask db upgrade`, start the Engine and the workers, then `npm run dev`.
2. **Author role**: send a request as a hiker, approve it in another browser; the hiker gets the author pages without a new login. Repeat with a
   rejection and its reason; check both emails.
3. **Users**: search, role filter, pages; delete a disposable account and check that its session ends.
4. **Notifications**: record a crossing on a trail followed by somebody who is signed out; after login it must be in the list as
   unread. Mark one, then all, and reload.
5. **Storm**: lower `STORM_WIND_KMH` on the Engine and run the worker. The follower gets a toast, the row stays after a reload, a second run
   sends nothing.
6. **PDF**: ask for a report, go to another page and back, download it, open it.
7. **Popular, top authors**: the home section is titled "Popularne staze"; a new rating changes the order.
8. `npm test`, `npm run build`, then change the status in SPEC_COMPLIANCE.md only for what was seen working.
