# API Contract – Hiking Trails Platform

This is the agreement between the backend and the frontend. **Whoever changes a route or a JSON shape updates this file first** and lets Nemanja know.

Owners: 🟦 Luka · 🟩 Marko · 🟧 Milan

---

## 1. General rules

| Topic | Agreement |
|---|---|
| Base URL | `http://localhost:5000/api` (in production from `VITE_API_URL`) |
| Format | JSON, `Content-Type: application/json` (except image upload) |
| Authentication | Header `Authorization: Bearer <access_token>` |
| Dates | `"2026-12-10"` (date) and `"2026-12-10T21:25:00+00:00"` (datetime, UTC, ISO 8601) |
| Field names | `snake_case` |
| Enum values | English (`"hiker"`, `"medium"`...); Serbian UI labels are in section 9 |
| Images | first `POST /uploads/images` → returns `url`, then send the `url` in JSON |
| Pagination | query `?page=1&per_page=20` (max 100) |

### List response (pagination)

```json
{ "items": [ ... ], "page": 1, "per_page": 20, "total": 57 }
```

### Errors (always the same shape)

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Some fields are invalid.",
    "fields": { "email": "Email is already taken." }
  }
}
```

| HTTP | `code` | When |
|---|---|---|
| 400 | `VALIDATION_ERROR` | invalid fields (`fields` says which) |
| 401 | `UNAUTHORIZED` | no token, token expired or blocklisted |
| 401 | `INVALID_CREDENTIALS` | wrong email or password |
| 403 | `FORBIDDEN` | role not allowed, or not the owner of the resource |
| 404 | `NOT_FOUND` | does not exist |
| 409 | `CONFLICT` | e.g. email taken, a pending request already exists |
| 423 | `ACCOUNT_LOCKED` | 3 failed logins, temporary lock |
| 501 | `NOT_IMPLEMENTED` | route not implemented yet (stub) |

---

## 2. Objects (JSON shapes)

### UserSummary
```json
{ "id": 7, "first_name": "Ana", "last_name": "Jović", "profile_image_url": "https://..." }
```

### User (full profile, only for the user themself and for admins)
```json
{
  "id": 7, "first_name": "Ana", "last_name": "Jović", "email": "ana@mail.com",
  "birth_date": "1999-04-12", "gender": "female",
  "country": "Srbija", "street": "Bulevar oslobođenja", "street_number": "12a",
  "role": "hiker", "profile_image_url": null,
  "created_at": "2026-12-01T10:00:00+00:00"
}
```

### RoleRequest
```json
{
  "id": 3, "user": { "...UserSummary", "email": "ana@mail.com" },
  "status": "pending", "rejection_reason": null,
  "created_at": "...", "decided_at": null
}
```

### MountainRange
```json
{ "id": 1, "name": "Stara planina" }
```

### TrailInput (body for POST/PUT trail)
```json
{
  "name": "Stara planina – uspon na Midžor sa Babinog zuba",
  "mountain_range_id": 1,
  "trail_type": "summit",
  "difficulty": "medium",
  "length_km": 14.5,
  "total_ascent_m": 820,
  "highest_point_m": 2169,
  "peak_latitude": 43.3958,
  "peak_longitude": 22.6772,
  "recommended_season": "summer",
  "recommended_start_time": "early_morning",
  "estimated_duration_min": 360,
  "group_size_min": 2,
  "group_size_max": 8,
  "equipment": "Hiking boots, poles, 2 l of water, windbreaker",
  "steps": ["Babin zub – Golema čuka (1 h)", "Golema čuka – Midžor (1.5 h)"],
  "image_url": "https://...",
  "tags": {
    "is_marked": true, "has_water_source": false, "has_mountain_hut": true,
    "kid_friendly": false, "pets_allowed": true
  }
}
```
Everything is required except `image_url`. `steps` has at least 1 element. Missing `tags` fields default to `false`.

### TrailListItem (for lists and cards)
```json
{
  "id": 12, "name": "...", "mountain_range": { "id": 1, "name": "Stara planina" },
  "author": { "...UserSummary" },
  "trail_type": "summit", "difficulty": "medium",
  "length_km": 14.5, "total_ascent_m": 820, "highest_point_m": 2169,
  "estimated_duration_min": 360, "image_url": "https://...",
  "average_rating": 4.3, "rating_count": 18, "favorites_count": 25
}
```

### TrailDetail
All fields from TrailInput, but with a `mountain_range` object instead of `mountain_range_id`, plus:
```json
{
  "id": 12,
  "author": { "...UserSummary" },
  "average_rating": 4.3, "rating_count": 18, "favorites_count": 25, "followers_count": 6,
  "my_rating": 5,          // null if not rated or not logged in
  "is_favorite": true,
  "is_following": false,
  "can_edit": false,       // true only for the trail's author
  "created_at": "...", "updated_at": "..."
}
```
Transits, comments and the weather are **not** returned here but from separate routes, so a weather API outage cannot break the trail page.

### Comment
```json
{
  "id": 40, "trail_id": 12, "user": { "...UserSummary" },
  "title": "Great trail", "text": "...", "image_url": null, "created_at": "..."
}
```

### Transit
```json
{
  "id": 91, "trail_id": 12, "trail_name": "...", "user": { "...UserSummary" },
  "date": "2026-08-14", "duration_minutes": 315, "distance_km": 14.2,
  "weather": "sunny", "image_url": null, "created_at": "..."
}
```
The frontend collects hours and minutes and sends the total as `duration_minutes`.

### Weather
```json
{
  "status": "live",            // "live" | "stale" | "unavailable"
  "fetched_at": "2026-12-10T20:00:00+00:00",
  "current": {
    "temperature_c": -3.4, "wind_kmh": 41.0, "precipitation_mm": 0.2, "visibility_m": 8000
  },
  "daily": [
    { "date": "2026-12-11", "temperature_min_c": -8.1, "temperature_max_c": -1.0,
      "precipitation_mm": 4.5, "wind_max_kmh": 55.0, "weather_code": 71 }
  ]
}
```
- `live`: fresh data. `daily` always has 3 days.
- `stale`: the API is down, the backup copy is returned. The frontend shows "data may be out of date".
- `unavailable`: no backup copy either; `current` and `daily` are `null`. The frontend shows "forecast currently unavailable".
- The HTTP status is **always 200**, unless the trail does not exist (404).

### Notification
```json
{
  "id": 301, "type": "storm_warning",
  "title": "Warning: strong wind",
  "message": "Wind up to 72 km/h is forecast on the trail \"Midžor sa Babinog zuba\".",
  "trail_id": 12,
  "data": { "storm_kind": "strong_wind", "wind_kmh": 72 },
  "is_read": false, "created_at": "..."
}
```
`data` by type:
- `new_transit`: `{ "transit_id": 91, "user": UserSummary }`
- `storm_warning`: `{ "storm_kind": "thunderstorm" | "strong_wind" | "heavy_precipitation", ... }`
- `role_decision`: `{ "status": "approved" | "rejected", "rejection_reason": "..." }`

---

## 3. Authentication 🟦 Luka

| Method | Route | Who | Body → Response |
|---|---|---|---|
| POST | `/auth/register` | anyone | `{first_name, last_name, email, password, birth_date, gender, country, street, street_number}` → `201 User` |
| POST | `/auth/login` | anyone | `{email, password}` → `200 {access_token, user: User}` |
| POST | `/auth/logout` | logged in | → `204` (token goes to the Redis blocklist until it expires) |
| GET | `/auth/me` | logged in | → `200 User` |

Login errors:
- wrong credentials → `401 INVALID_CREDENTIALS`, `"fields": {}` plus `"remaining_attempts": 2` inside `error`
- locked → `423 ACCOUNT_LOCKED` plus `"retry_after_seconds": 812` inside `error`

Password: at least 8 characters, at least one letter and one digit.

## 4. Users, images, author role requests 🟦 Luka

| Method | Route | Who | Body → Response |
|---|---|---|---|
| GET | `/users/me` | logged in | → `User` |
| PUT | `/users/me` | logged in | same fields as register (without `password`) + `profile_image_url` → `User` |
| PUT | `/users/me/password` | logged in | `{current_password, new_password}` → `204` |
| POST | `/uploads/images` | logged in | `multipart/form-data`, field `file` (jpg/png/webp, max 5 MB) → `201 {url}` |
| POST | `/role-requests` | hiker | → `201 RoleRequest` (`409` if a pending request already exists) |
| GET | `/role-requests/me` | logged in | → `RoleRequest[]` (own, newest first) |

Image uploads are stored in Cloudinary and return an HTTPS URL. Invalid or unsupported
image data, including images above 25 megapixels, returns `400 VALIDATION_ERROR`. A file
over 5 MiB returns `413 VALIDATION_ERROR`. Missing storage configuration or a failed cloud
upload returns `503 SERVICE_UNAVAILABLE`. To save the URL on a profile, send it as
`profile_image_url` in `PUT /users/me` along with the required profile fields.

A successful role request is saved with status `pending` and emits `role_request:created`
to administrators. An account with an earlier rejected request may submit a new one.

## 5. Admin 🟦 Luka / 🟩 Marko

| Method | Route | Owner | Body → Response |
|---|---|---|---|
| GET | `/admin/users?role=&search=` | Luka | → paginated `User[]` |
| DELETE | `/admin/users/{id}` | Luka | → `204` (cannot delete themself) |
| GET | `/admin/role-requests?status=pending` | Luka | → paginated `RoleRequest[]` |
| POST | `/admin/role-requests/{id}/approve` | Luka | → `RoleRequest` (+ email to the user) |
| POST | `/admin/role-requests/{id}/reject` | Luka | `{reason}` (required) → `RoleRequest` (+ email) |
| GET | `/admin/stats` | Marko | → `{users_total, hikers, authors, trails_total}` |
| POST | `/admin/reports` | Marko | → `202 {report_id}` (PDF is generated in a separate process) |
| GET | `/admin/reports/{report_id}` | Marko | → `{status: "pending" \| "done" \| "failed"}` |
| GET | `/admin/reports/{report_id}/download` | Marko | → `application/pdf` |

The user list supports an optional `role` filter and case-insensitive `search` by name or
email. Results are ordered from newest to oldest. An invalid role returns `400`.
Deleting a user returns `404` if the account does not exist or `403` for the current
administrator's own account. A successful deletion applies the database's foreign-key
rules and invalidates the popular trails and top authors caches.

The role-request list defaults to `pending` and also accepts `approved` and `rejected`.
Approving or rejecting a request returns `404` if it does not exist and `409` if it has
already been decided. Rejection requires a nonblank `reason`. The decision, in-app
notification and email job are saved in one transaction. After commit the API sends
`notification` to the applicant and `role_request:updated` to administrators. A separate
email worker delivers the queued message.

Frontend flow for the report: POST, then GET the status every 1–2 s until it is `done`, then download.

## 6. Trails, ratings, favorites, comments, authors 🟩 Marko

| Method | Route | Who | Body → Response |
|---|---|---|---|
| GET | `/mountain-ranges` | anyone | → `MountainRange[]` |
| GET | `/trails` | anyone | query below → paginated `TrailListItem[]` |
| GET | `/trails/popular?limit=10` | anyone | → `TrailListItem[]` (Redis cache) |
| GET | `/trails/{id}` | anyone | → `TrailDetail` |
| POST | `/trails` | author | `TrailInput` → `201 TrailDetail` |
| PUT | `/trails/{id}` | author of this trail | `TrailInput` → `TrailDetail` |
| DELETE | `/trails/{id}` | author of this trail | → `204` |
| PUT | `/trails/{id}/rating` | logged in, not the trail's author | `{value: 1-5}` → `{average_rating, rating_count, my_rating}` |
| DELETE | `/trails/{id}/rating` | logged in | → same as above |
| PUT | `/trails/{id}/favorite` | logged in | → `204` |
| DELETE | `/trails/{id}/favorite` | logged in | → `204` |
| GET | `/users/me/favorites` | logged in | → paginated `TrailListItem[]` |
| GET | `/trails/{id}/comments` | anyone | → paginated `Comment[]` (newest first) |
| POST | `/trails/{id}/comments` | logged in | `{title, text, image_url?}` → `201 Comment` (+ queued email to the trail's author when someone else comments) |
| DELETE | `/comments/{id}` | comment's author | → `204` |
| GET | `/authors/top?limit=5` | anyone | → `[{author: UserSummary, average_rating, trails_count}]` (Redis cache) |
| GET | `/authors/{id}` | anyone | → AuthorProfile (below) |

Query for `GET /trails`: `search`, `mountain_range_id`, `difficulty`, `trail_type`, `author_id`, `sort` = `newest` (default) \| `rating` \| `favorites`, plus `page`, `per_page`.

AuthorProfile:
```json
{
  "author": { "...UserSummary", "country": "Srbija" },
  "joined_at": "2026-03-01T...",
  "trails_count": 6,
  "average_rating": 4.4,
  "highest_peak": { "trail_id": 12, "trail_name": "...", "highest_point_m": 2169 },  // null if no transits
  "trails": [ TrailListItem, ... ]
}
```

## 7. Transits, following, weather, notifications 🟧 Milan

| Method | Route | Who | Body → Response |
|---|---|---|---|
| GET | `/trails/{id}/transits` | anyone | → paginated `Transit[]` + field `record: Transit \| null` (fastest) |
| POST | `/trails/{id}/transits` | logged in | `{date, duration_minutes, distance_km, weather, image_url?}` → `201 Transit` |
| GET | `/users/me/transits` | logged in | → paginated `Transit[]` |
| PUT | `/transits/{id}` | owner of the entry | same body as POST → `Transit` |
| DELETE | `/transits/{id}` | owner of the entry | → `204` |
| PUT | `/trails/{id}/follow` | logged in | → `204` |
| DELETE | `/trails/{id}/follow` | logged in | → `204` |
| GET | `/users/me/followed` | logged in | → paginated `TrailListItem[]` |
| GET | `/trails/{id}/weather` | anyone | → `Weather` |
| GET | `/notifications?unread=true` | logged in | → paginated `Notification[]` + field `unread_count` |
| POST | `/notifications/{id}/read` | logged in | → `204` |
| POST | `/notifications/read-all` | logged in | → `204` |

A transit's `date` must not be in the future. `duration_minutes` must be > 0 and at most
`TRANSIT_MAX_DURATION_MIN` (server config, default 10080 = one week); `distance_km` must be > 0.

---

## 8. WebSocket (Socket.IO)

Libraries: **Flask-SocketIO** on the backend, **socket.io-client** (4.x) on the frontend.

### Connecting
```js
const socket = io(API_ORIGIN, { auth: { token: accessToken } });
```
- Without a valid token the server refuses the connection.
- The server puts the user into rooms automatically: `user:<id>` for everyone, plus `admins` for admins.
- After login or logout the frontend reconnects.

### Server → client events

| Event | Room | Payload | Sent by |
|---|---|---|---|
| `notification` | `user:<id>` | `Notification` | Milan (new transit, storm), Luka (role decision) |
| `role_request:created` | `admins` | `RoleRequest` | Luka |
| `role_request:updated` | `admins` | `RoleRequest` | Luka (so the request disappears for other admins) |

Rule: every `notification` event is **first written to the `notifications` table**, then emitted with the same JSON. Socket.IO uses Redis as a message queue, so worker processes (storm, email) can emit too. Everyone emits through the shared helpers (`emit_to_user`, `emit_to_admins`, see PLAN.md).

The client sends no events to the server; all actions go through REST.

---

## 9. Enum values and Serbian UI labels

| Field | Value → Label |
|---|---|
| `role` | `hiker` Planinar · `author` Autor · `admin` Administrator |
| `gender` | `male` Muški · `female` Ženski · `other` Drugo |
| `trail_type` | `circular` Kružna · `one_way` Jednosmerna · `summit` Uspon na vrh · `ridge` Grebenska · `river` Staza uz reku |
| `difficulty` | `easy` Laka · `medium` Srednja · `hard` Zahtevna |
| `recommended_season` | `spring` Proleće · `summer` Leto · `autumn` Jesen · `winter` Zima · `all_year` Cele godine |
| `recommended_start_time` | `early_morning` Rano jutro · `morning` Jutro · `midday` Podne · `afternoon` Popodne |
| `weather` | `sunny` Sunčano · `cloudy` Oblačno · `rain` Kiša · `snow` Sneg · `fog` Magla |
| `notification.type` | `new_transit` Novi prelazak · `storm_warning` Upozorenje o nevremenu · `role_decision` Odluka o ulozi |
| `storm_kind` | `thunderstorm` Grmljavina · `strong_wind` Jak vetar · `heavy_precipitation` Obilne padavine |
| `role_request.status` | `pending` Na čekanju · `approved` Odobren · `rejected` Odbijen |
| Trail tags | `is_marked` Markirana · `has_water_source` Izvor vode · `has_mountain_hut` Planinarski dom · `kid_friendly` Pogodno za decu · `pets_allowed` Dozvoljeni ljubimci |

---

## 10. Redis keys (to avoid collisions)

| Key | TTL | Owner | Purpose |
|---|---|---|---|
| `login:fail:<email>` | 15 min | Luka | failed login count |
| `login:lock:<email>` | 15 min | Luka | exists = locked |
| `jwt:blocklist:<jti>` | until token expiry | Luka | logged-out tokens |
| `cache:trails:popular:<limit>` | 10 min | Marko | popular trails list |
| `cache:authors:top:<limit>` | 10 min | Marko | top authors |
| `report:<id>:status` | 1 h | Marko | PDF report status |
| `weather:<lat2>:<lon2>` | 30 min | Milan | forecast (coordinates rounded to 2 decimals) |
| `weather:backup:<lat2>:<lon2>` | 6 h | Milan | backup copy |
| `breaker:weather:failures` | – | Milan | consecutive failures |
| `breaker:weather:open` | 60 s | Milan | exists = breaker open |
| `breaker:weather:probe` | 10 s | Milan | lock for the single probe call (half-open) |
| `storm:sent:<trail_id>:<storm_kind>:<date>` | 24 h | Milan | warning already sent |

Invalidation (Marko): a new/edited/deleted trail and a new/deleted rating or favorite → delete `cache:trails:popular:*` and `cache:authors:top:*`. Editing the peak coordinates → Marko calls Milan's `invalidate_weather(lat, lon)`.
