# Database Model – Hiking Trails Platform

PostgreSQL + SQLAlchemy (Flask-SQLAlchemy), migrations with Flask-Migrate (Alembic).

Owners: 🟦 Luka · 🟩 Marko · 🟧 Milan. Changes to someone else's table are agreed with its owner, and one person creates the migration, so Alembic doesn't end up with two heads.

---

## 1. ER diagram

```mermaid
erDiagram
    users ||--o{ role_requests : "submits"
    role_requests ||--o| role_decision_emails : "queues"
    users ||--o{ trails : "publishes"
    mountain_ranges ||--o{ trails : "contains"
    trails ||--o{ trail_steps : "sections"
    users ||--o{ ratings : "rates"
    trails ||--o{ ratings : ""
    users ||--o{ favorites : "favorites"
    trails ||--o{ favorites : ""
    users ||--o{ comments : "writes"
    trails ||--o{ comments : ""
    comments ||--o| comment_emails : "queues"
    users ||--o{ transits : "logs"
    trails ||--o{ transits : ""
    users ||--o{ trail_follows : "follows"
    trails ||--o{ trail_follows : ""
    users ||--o{ notifications : "receives"
    trails |o--o{ notifications : "refers to"
```

---

## 2. General rules

- Every table has `created_at TIMESTAMPTZ NOT NULL` (UTC, default = now).
- Enum columns are `VARCHAR(32)` holding the values from section 4 (SQLAlchemy `Enum(..., native_enum=False)`), with no native PG enum type, so migrations don't break when a value is added.
- Images are stored in the database only as a URL (`VARCHAR(500)`); the file lives on Cloudinary or in the local `uploads/` folder.
- Deleting a user deletes everything they own (trails, ratings, comments, transits...) via `ON DELETE CASCADE`.
- Passwords are stored only as a hash (`werkzeug.security` or bcrypt).

---

## 3. Tables

### 🟦 `users`
| Column | Type | Null | Notes |
|---|---|---|---|
| id | SERIAL PK | | |
| first_name | VARCHAR(80) | no | |
| last_name | VARCHAR(80) | no | |
| email | VARCHAR(255) | no | UNIQUE, index, stored lowercase |
| password_hash | VARCHAR(255) | no | |
| birth_date | DATE | no | |
| gender | enum `Gender` | no | |
| country | VARCHAR(80) | no | |
| street | VARCHAR(120) | no | |
| street_number | VARCHAR(20) | no | string because of values like "12a" |
| role | enum `Role` | no | default `hiker` |
| profile_image_url | VARCHAR(500) | yes | |
| created_at | TIMESTAMPTZ | no | = date the user joined the platform |

### 🟦 `role_requests`
A hiker's request to become an author.

| Column | Type | Null | Notes |
|---|---|---|---|
| id | SERIAL PK | | |
| user_id | FK → users.id | no | CASCADE, index |
| status | enum `RoleRequestStatus` | no | default `pending`, index |
| rejection_reason | TEXT | yes | required when `rejected` (checked by the route) |
| decided_at | TIMESTAMPTZ | yes | |
| decided_by_id | FK → users.id | yes | admin who decided, `SET NULL` |
| created_at | TIMESTAMPTZ | no | |

Constraint: partial unique index `(user_id) WHERE status = 'pending'`, so a user can have at most one pending request.

### 🟦 `role_decision_emails`

Pending SMTP jobs. An admin decision and its job are committed together. The worker removes
the job after delivery or reschedules it following an SMTP failure.

| Column | Type | Null | Notes |
|---|---|---|---|
| request_id | PK, FK → role_requests.id | no | CASCADE, one pending email per decision |
| next_attempt_at | TIMESTAMPTZ | no | defaults to now, set to the next retry time on failure |
| created_at | TIMESTAMPTZ | no | time the decision was queued |

### 🟦 `comment_emails`

Pending SMTP jobs written with new comments on another user's trail. A comment deleted
before delivery removes its pending job through the foreign key.

| Column | Type | Null | Notes |
|---|---|---|---|
| comment_id | PK, FK → comments.id | no | CASCADE, one pending email per comment |
| next_attempt_at | TIMESTAMPTZ | no | defaults to now, set to the next retry time on failure |
| created_at | TIMESTAMPTZ | no | time the comment notification was queued |

### 🟩 `mountain_ranges`
A separate table (not free text), so the "most visited mountain range" report groups correctly. Filled by the seed.

| Column | Type | Null | Notes |
|---|---|---|---|
| id | SERIAL PK | | |
| name | VARCHAR(100) | no | UNIQUE |

Seed: Stara planina, Kopaonik, Tara, Zlatibor, Šar planina, Prokletije, Suva planina, Rtanj, Fruška gora, Divčibare (Maljen), Golija, Zlatar.

### 🟩 `trails`
| Column | Type | Null | Notes |
|---|---|---|---|
| id | SERIAL PK | | |
| author_id | FK → users.id | no | CASCADE, index |
| mountain_range_id | FK → mountain_ranges.id | no | index |
| name | VARCHAR(200) | no | |
| trail_type | enum `TrailType` | no | |
| difficulty | enum `Difficulty` | no | index |
| length_km | FLOAT | no | > 0 |
| total_ascent_m | INTEGER | no | >= 0 |
| highest_point_m | INTEGER | no | elevation of the highest point |
| peak_latitude | FLOAT | no | -90..90, used for the forecast |
| peak_longitude | FLOAT | no | -180..180, used for the forecast |
| recommended_season | enum `Season` | no | |
| recommended_start_time | enum `TimeOfDay` | no | recommended time of day to start |
| estimated_duration_min | INTEGER | no | > 0 |
| group_size_min | INTEGER | no | >= 1, default 1 |
| group_size_max | INTEGER | no | >= group_size_min |
| equipment | TEXT | no | required equipment |
| image_url | VARCHAR(500) | yes | |
| is_marked | BOOLEAN | no | default false |
| has_water_source | BOOLEAN | no | default false |
| has_mountain_hut | BOOLEAN | no | default false |
| kid_friendly | BOOLEAN | no | default false |
| pets_allowed | BOOLEAN | no | default false |
| created_at | TIMESTAMPTZ | no | |
| updated_at | TIMESTAMPTZ | no | updated on edit |

CHECK constraints: `length_km > 0`, `total_ascent_m >= 0`, `estimated_duration_min > 0`, coordinate ranges, `group_size_min >= 1 AND group_size_max >= group_size_min`.

### 🟩 `trail_steps`
Route description by sections.

| Column | Type | Null | Notes |
|---|---|---|---|
| id | SERIAL PK | | |
| trail_id | FK → trails.id | no | CASCADE, index |
| position | INTEGER | no | order, starting at 1 |
| description | TEXT | no | |

UNIQUE `(trail_id, position)`. When a trail is edited, its steps are deleted and inserted again.

### 🟩 `ratings`
| Column | Type | Null | Notes |
|---|---|---|---|
| user_id | FK → users.id | no | part of PK, CASCADE |
| trail_id | FK → trails.id | no | part of PK, CASCADE, index |
| value | SMALLINT | no | CHECK 1..5 |
| created_at | TIMESTAMPTZ | no | |
| updated_at | TIMESTAMPTZ | no | |

PK `(user_id, trail_id)`: one rating per user per trail; rating again updates the value. An author cannot rate their own trail (checked by the route).

### 🟩 `favorites`
| Column | Type | Null | Notes |
|---|---|---|---|
| user_id | FK → users.id | no | part of PK, CASCADE |
| trail_id | FK → trails.id | no | part of PK, CASCADE, index |
| created_at | TIMESTAMPTZ | no | |

### 🟩 `comments`
| Column | Type | Null | Notes |
|---|---|---|---|
| id | SERIAL PK | | |
| trail_id | FK → trails.id | no | CASCADE, index |
| user_id | FK → users.id | no | CASCADE |
| title | VARCHAR(150) | no | |
| text | TEXT | no | |
| image_url | VARCHAR(500) | yes | |
| created_at | TIMESTAMPTZ | no | |

### 🟧 `transits`
Transit log (completed hikes).

| Column | Type | Null | Notes |
|---|---|---|---|
| id | SERIAL PK | | |
| trail_id | FK → trails.id | no | CASCADE, index |
| user_id | FK → users.id | no | CASCADE, index |
| date | DATE | no | not in the future (checked by the route) |
| duration_minutes | INTEGER | no | > 0 and ≤ `TRANSIT_MAX_DURATION_MIN` (default 10080, checked by the route), the frontend collects hours + minutes |
| distance_km | FLOAT | no | > 0 |
| weather | enum `WeatherCondition` | no | |
| image_url | VARCHAR(500) | yes | |
| created_at | TIMESTAMPTZ | no | |

Index `(trail_id, duration_minutes)`, since a trail's record is the smallest `duration_minutes`.

### 🟧 `trail_follows`
| Column | Type | Null | Notes |
|---|---|---|---|
| user_id | FK → users.id | no | part of PK, CASCADE |
| trail_id | FK → trails.id | no | part of PK, CASCADE, index |
| created_at | TIMESTAMPTZ | no | |

### 🟧 `notifications`
Every WebSocket notification is also stored here, so a user who wasn't logged in sees it later.

| Column | Type | Null | Notes |
|---|---|---|---|
| id | SERIAL PK | | |
| user_id | FK → users.id | no | CASCADE |
| type | enum `NotificationType` | no | |
| title | VARCHAR(200) | no | |
| message | TEXT | no | |
| trail_id | FK → trails.id | yes | `SET NULL` (the trail may be deleted) |
| data | JSON | no | default `{}`, content depends on type (see API.md) |
| is_read | BOOLEAN | no | default false |
| created_at | TIMESTAMPTZ | no | |

Index `(user_id, is_read, created_at)`.

---

## 4. Enums

| Enum | Values |
|---|---|
| `Role` | `hiker`, `author`, `admin` |
| `Gender` | `male`, `female`, `other` |
| `RoleRequestStatus` | `pending`, `approved`, `rejected` |
| `TrailType` | `circular`, `one_way`, `summit`, `ridge`, `river` |
| `Difficulty` | `easy`, `medium`, `hard` |
| `Season` | `spring`, `summer`, `autumn`, `winter`, `all_year` |
| `TimeOfDay` | `early_morning`, `morning`, `midday`, `afternoon` |
| `WeatherCondition` | `sunny`, `cloudy`, `rain`, `snow`, `fog` |
| `NotificationType` | `new_transit`, `storm_warning`, `role_decision` |
| `StormKind` (only inside `notifications.data`) | `thunderstorm`, `strong_wind`, `heavy_precipitation` |

Serbian UI labels are in API.md, section 9.

---

## 5. Derived values (computed by queries, not stored)

| Value | How |
|---|---|
| Trail average rating | `AVG(ratings.value)` per `trail_id` |
| Favorites / followers count | `COUNT` from `favorites` / `trail_follows` |
| Record transit | the `transits` row with the smallest `duration_minutes` for the trail |
| Author average rating | `AVG(ratings.value)` across all of the author's trails |
| Author's highest summit | `MAX(trails.highest_point_m)` across trails in **their own** `transits` |
| Most visited mountain range | `COUNT(transits)` grouped by `trails.mountain_range_id` |
| Hiker / author count | `COUNT(users)` by `role` |

Popular trails and top authors are cached in Redis (see API.md, section 10).
