# Demo checklist for the defense

**Ready** = works with the Engine on `main` today. **Needs …** = the client is finished, the named backend part is not.
Try the whole list once on the computers that will be used.

## Preparation

- [ ] Postgres and Redis: `docker compose -f docker-compose.dev.yml up -d` (from the repository root)
- [ ] Engine: `flask db upgrade`, `flask seed` (administrator from `ADMIN_EMAIL` / `ADMIN_PASSWORD` of `backend/.env`, 12 mountain ranges), `python run.py`
- [ ] Accounts: register one hiker for every browser through `/registracija`. The author gets the role from the administrator in the application
      (needs `feature/luka-admin-role-decisions`)
- [ ] Until that branch is merged, `demo:seed` can run with the seeded administrator's account, which the Engine also allows to publish trails
- [ ] Trails: `npm run demo:seed` with `DEMO_AUTHOR_EMAIL` and `DEMO_AUTHOR_PASSWORD`, optionally `DEMO_HIKERS`
      ([details](scripts/demo-data/README.md)). It writes 22 trails, ratings, comments and crossings; the figures are invented and say so
- [ ] Passwords stay out of the repository: `scripts/demo-data/accounts.local` is ignored by Git and holds the local development accounts
- [ ] `CLOUDINARY_URL` on the Engine, otherwise every upload answers that the photo storage is not available
- [ ] Internet, for the forecast and the demo photographs
- [ ] Two browsers, or a normal and a private window: **A** hiker, **B** author, later administrator
- [ ] Several computers: build the client with the Engine's LAN address and set `CLIENT_URL` to the address at which the client is opened

Tabs of one browser share the login. Two accounts need two browsers or a private window.

## 1. Accounts and roles

- [ ] **Ready.** `/registracija`: send the empty form (messages at the fields), then a valid one; the user is signed in as a hiker
- [ ] **Ready.** Sign out, then three wrong passwords: attempts left, then the countdown of 15 minutes. Use an account not needed later
- [ ] **Ready.** As a guest open `/dnevnik`: login, then back to the journal
- [ ] **Ready.** As a hiker open `/admin` and `/staze/nova`: no access

## 2. Finding trails

- [ ] **Ready.** Home page, then search and filters on `/staze`; the address keeps them, Back works
- [ ] **Ready.** A trail page: all data, segments, tags, summit forecast, fastest crossing, comments
- [ ] **Needs `GET /trails/popular`** (Marko) for "Popularne staze"; until then the section is "Najbolje ocenjene staze"

## 3. Author

- [ ] **Ready.** "Objavi stazu": empty form, then a full one with coordinates and preview
- [ ] **Ready with `CLOUDINARY_URL`.** Photograph of the trail
- [ ] **Ready.** Edit it, find it in "Moje staze", delete it
- [ ] **Ready.** On somebody else's trail there is no edit or delete
- [ ] **Ready.** Author's profile `/autori/:id`: joining date, number of trails, average rating, highest summit, trails

## 4. Hiker

- [ ] **Ready.** Add to favourites, follow, find both in `/omiljene` and `/pracene`
- [ ] **Ready.** Rate a trail, change the rating, see the new average
- [ ] **Ready.** Write a comment and delete it
- [ ] **Ready.** Record a crossing (hours and minutes, weather), edit and delete it in `/dnevnik`; a faster one becomes the record
- [ ] **Ready.** Edit the profile; the name changes in the header
- [ ] **Needs the email job** (Marko, Luka): message to the trail's author about a comment

## 5. Real time

- [ ] **Ready.** A follows a trail, B records a crossing on it: A gets the notification without a refresh, B gets none
- [ ] **Ready.** Stop the Engine for half a minute while A is on `/obavestenja`: a note appears, and the connection returns by itself
- [ ] **Needs `/notifications*`** (Milan): A signs out, B records a crossing, A signs in and finds it unread

## 6. Weather

Commands for each state: [scripts/demo-data/README.md](scripts/demo-data/README.md#seeing-the-three-weather-states).

- [ ] **Ready.** Live forecast with the next three days
- [ ] **Ready.** Breaker open, backup copy: "Podaci možda nisu aktuelni"
- [ ] **Ready.** No backup copy: message, the rest of the page works, "Proveri ponovo"
- [ ] **Needs `storm_worker.py`** (Milan): warning with trail name and kind of storm, in real time
- [ ] **Needs `storm_worker.py` and `GET /notifications`** (Milan): the same warning at the next login

## 7. Administrator

- [ ] **Ready.** A hiker sends a request on `/postani-autor`; the administrator sees it at once on `/admin/zahtevi`
- [ ] **Needs `feature/luka-admin-role-decisions` on `main`** (Luka): reject with a reason, new request, approve; the hiker gets the author pages
      without a new login, and an email
- [ ] **Needs `GET /admin/users` and `DELETE /admin/users/{id}`** (Luka): list, search, delete a disposable account
- [ ] **Needs `GET /admin/stats` and `GET /authors/top`** (Marko): totals and best authors
- [ ] **Needs `/admin/reports*` and `report_worker.py`** (Marko): generate and open the PDF

## If a backend part is not finished

`npm run dev:simulation` plays the missing administration and notification answers in the browser, in a box labelled "Simulacija događaja". It shows how the
**client** behaves. Say clearly that it is a simulation: it does not prove the feature, and it is not part of the production build.
