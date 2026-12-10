# Plan for Claude Code – initial repo and Flask skeleton

> **How to use:** put `docs/API.md`, `docs/MODEL.md`, this file (`docs/PLAN.md`) and the specification (`docs/drs_spec.pdf`) into an empty repo, then tell Claude Code:
>
> *"Read docs/PLAN.md, docs/API.md and docs/MODEL.md and do everything in PLAN.md, step by step. At the end, go through the 'Verification' section."*

---

## 0. Goal and scope

Build the **shared foundation** of the project, on which Luka, Marko and Milan build the backend in parallel and Nemanja builds the frontend:

- the monorepo structure and all supporting files
- a Flask application that starts (app factory, configuration from `.env`, extensions)
- **all models exactly as in `docs/MODEL.md`** and the first migration
- **all routes from `docs/API.md` as stubs** returning `501 NOT_IMPLEMENTED`, each in its owner's blueprint
- shared infrastructure everyone uses: error format, JWT and role checks, pagination, the Socket.IO connection and a helper for emitting events
- a seed command (admin + mountain ranges)

**Do not implement** route business logic (registration, trails, weather, caching, workers...). The owners do that. `docs/API.md` and `docs/MODEL.md` are the source of truth; if something is unclear, ask instead of inventing fields.

---

## 1. Repo structure

```
drs-projekat/
├── README.md
├── .gitignore
├── .editorconfig
├── docker-compose.dev.yml        # only Postgres + Redis for local development
├── .github/
│   ├── CODEOWNERS
│   └── pull_request_template.md
├── docs/
│   ├── drs_spec.pdf
│   ├── PLAN.md
│   ├── API.md
│   └── MODEL.md
├── frontend/
│   └── README.md                 # Nemanja initializes it (Vite + React); placeholder only
└── backend/
    ├── .env.example
    ├── requirements.txt
    ├── run.py                    # dev: socketio.run(app)
    ├── wsgi.py                   # prod: gunicorn -k eventlet -w 1 wsgi:app
    ├── migrations/               # flask db init
    ├── uploads/.gitkeep          # local images (gitignored except .gitkeep)
    └── app/
        ├── __init__.py           # create_app()
        ├── config.py
        ├── extensions.py
        ├── cli.py                # flask seed
        ├── models/
        │   ├── __init__.py       # imports all models
        │   ├── base.py           # utcnow, enum_column, TimestampMixin
        │   ├── enums.py
        │   ├── user.py           # 🟦 User, RoleRequest
        │   ├── trail.py          # 🟩 MountainRange, Trail, TrailStep
        │   ├── trail_social.py   # 🟩 Rating, Favorite, Comment
        │   ├── transit.py        # 🟧 Transit, TrailFollow
        │   └── notification.py   # 🟧 Notification
        ├── api/                  # blueprints, all under /api
        │   ├── __init__.py       # register_blueprints(app)
        │   ├── auth.py           # 🟦
        │   ├── users.py          # 🟦 /users/me, /uploads, /role-requests
        │   ├── admin.py          # 🟦 users and role requests
        │   ├── reports.py        # 🟩 /admin/stats, /admin/reports
        │   ├── trails.py         # 🟩 trails, mountain ranges, ratings, favorites
        │   ├── comments.py       # 🟩
        │   ├── authors.py        # 🟩
        │   ├── transits.py       # 🟧 transits and following
        │   ├── weather.py        # 🟧
        │   └── notifications.py  # 🟧
        ├── services/             # business logic; routes stay thin
        │   ├── __init__.py
        │   ├── email_service.py      # 🟦 empty, docstring only
        │   ├── image_service.py      # 🟦 empty
        │   ├── cache_service.py      # 🟩 empty
        │   ├── report_service.py     # 🟩 empty
        │   ├── weather_service.py    # 🟧 empty
        │   └── notification_service.py  # 🟧 empty
        ├── repositories/         # data access; services call these, routes never do
        │   ├── __init__.py
        │   ├── base.py               # shared rules (no commit, return Select for pagination)
        │   ├── user_repository.py        # 🟦 empty, docstring only
        │   ├── trail_repository.py       # 🟩 empty
        │   ├── trail_social_repository.py  # 🟩 empty
        │   ├── transit_repository.py     # 🟧 empty
        │   └── notification_repository.py  # 🟧 empty
        ├── workers/              # separate processes
        │   ├── __init__.py
        │   ├── email_worker.py   # 🟦 empty
        │   ├── report_worker.py  # 🟩 empty
        │   └── storm_worker.py   # 🟧 empty, run with: python -m app.workers.storm_worker
        ├── sockets/
        │   ├── __init__.py       # connect handler
        │   └── emit.py           # emit_to_user, emit_to_admins
        └── utils/
            ├── __init__.py
            ├── errors.py
            ├── auth.py
            ├── pagination.py
            └── validation.py     # small helpers: required, email, enum, number range
```

The empty `services`, `repositories` and `workers` files contain only a docstring naming the owner and briefly describing what they must do (taken from the specification), with no code.

---

## 2. Root files

**`.gitignore`**: Python (`__pycache__/`, `*.pyc`, `venv/`, `.venv/`), `.env` (but not `.env.example`), `backend/uploads/*` except `.gitkeep`, `*.pdf` inside `backend/` (generated reports), Node (`node_modules/`, `dist/`), IDE (`.idea/`, `.vscode/`), `.DS_Store`.

**`.editorconfig`**: UTF-8, LF, 4 spaces for `.py`, 2 for `.js/.ts/.jsx/.tsx/.json/.yml/.md`.

**`docker-compose.dev.yml`**: development only, not the final dockerization (Luka does that later):
- `postgres:16`, user/pass/db `drs`/`drs`/`drs`, port `5432`, named volume
- `redis:7`, port `6379`

**`README.md`**: short, in English:
1. what the project is (one sentence) and a link to `docs/`
2. who owns what (table as in API.md)
3. running the backend: `docker compose -f docker-compose.dev.yml up -d` → `cd backend` → `python -m venv venv` → activate → `pip install -r requirements.txt` → `cp .env.example .env` → `flask db upgrade` → `flask seed` → `python run.py`
4. running the workers (commands, once they exist)
5. working rules (section 10 of this plan)

**`.github/CODEOWNERS`**: exactly this content:

```
# Default: the whole team
*                                   @kukicl03 @roksandicm @milanmilosev1 @nemanjavuksa

# Shared docs: everyone reviews contract changes
/docs/                              @kukicl03 @roksandicm @milanmilosev1 @nemanjavuksa

# Frontend
/frontend/                          @nemanjavuksa

# Backend shared infrastructure (Luka)
/backend/app/__init__.py            @kukicl03
/backend/app/config.py              @kukicl03
/backend/app/extensions.py          @kukicl03
/backend/app/cli.py                 @kukicl03
/backend/app/utils/                 @kukicl03
/backend/app/sockets/               @kukicl03
/backend/requirements.txt           @kukicl03 @roksandicm @milanmilosev1
/backend/.env.example               @kukicl03 @roksandicm @milanmilosev1
/backend/migrations/                @kukicl03 @roksandicm @milanmilosev1
/docker-compose*.yml                @kukicl03
/backend/app/models/base.py         @kukicl03 @roksandicm @milanmilosev1
/backend/app/models/enums.py        @kukicl03 @roksandicm @milanmilosev1
/backend/app/repositories/__init__.py  @kukicl03 @roksandicm @milanmilosev1
/backend/app/repositories/base.py      @kukicl03 @roksandicm @milanmilosev1

# Luka: auth, users, admin, email
/backend/app/models/user.py         @kukicl03
/backend/app/api/auth.py            @kukicl03
/backend/app/api/users.py           @kukicl03
/backend/app/api/admin.py           @kukicl03
/backend/app/services/email_service.py  @kukicl03
/backend/app/services/image_service.py  @kukicl03
/backend/app/workers/email_worker.py    @kukicl03
/backend/app/repositories/user_repository.py @kukicl03

# Marko: trails, ratings, favorites, comments, authors, reports, cache
/backend/app/models/trail.py        @roksandicm
/backend/app/models/trail_social.py @roksandicm
/backend/app/api/trails.py          @roksandicm
/backend/app/api/comments.py        @roksandicm
/backend/app/api/authors.py         @roksandicm
/backend/app/api/reports.py         @roksandicm
/backend/app/services/cache_service.py  @roksandicm
/backend/app/services/report_service.py @roksandicm
/backend/app/workers/report_worker.py   @roksandicm
/backend/app/repositories/trail_repository.py        @roksandicm
/backend/app/repositories/trail_social_repository.py @roksandicm

# Milan: transits, following, weather, notifications, storm worker
/backend/app/models/transit.py      @milanmilosev1
/backend/app/models/notification.py @milanmilosev1
/backend/app/api/transits.py        @milanmilosev1
/backend/app/api/weather.py         @milanmilosev1
/backend/app/api/notifications.py   @milanmilosev1
/backend/app/services/weather_service.py      @milanmilosev1
/backend/app/services/notification_service.py @milanmilosev1
/backend/app/workers/storm_worker.py          @milanmilosev1
/backend/app/repositories/transit_repository.py      @milanmilosev1
/backend/app/repositories/notification_repository.py @milanmilosev1
```

**`.github/pull_request_template.md`**: what was done, which routes from API.md, whether there is a migration, how to test.

**`frontend/README.md`**: "Nemanja initializes this with `npm create vite@latest . -- --template react`. API contract: `../docs/API.md`."

---

## 3. `backend/requirements.txt`

```
Flask==3.1.*
Flask-SQLAlchemy==3.1.*
Flask-Migrate==4.1.*
Flask-JWT-Extended==4.7.*
Flask-SocketIO==5.5.*
Flask-Cors==6.0.*
SQLAlchemy==2.0.*
psycopg2-binary==2.9.*
redis==6.*
python-dotenv==1.*
requests==2.*
reportlab==4.*
cloudinary==1.*
eventlet==0.40.*
gunicorn==23.*
```

## 4. `backend/.env.example` and `config.py`

`.env.example` contains (with comments per group):

| Group | Variables (default) |
|---|---|
| Flask | `FLASK_APP=run.py`, `SECRET_KEY` |
| Database | `DATABASE_URL=postgresql+psycopg2://drs:drs@localhost:5432/drs` |
| Redis | `REDIS_URL=redis://localhost:6379/0` |
| JWT | `JWT_SECRET_KEY`, `JWT_ACCESS_TOKEN_EXPIRES_MIN=60` |
| Client | `CLIENT_URL=http://localhost:5173` (CORS and Socket.IO origin) |
| Login | `LOGIN_MAX_ATTEMPTS=3`, `LOGIN_LOCK_SECONDS=900` |
| Email | `MAIL_SERVER`, `MAIL_PORT=587`, `MAIL_USE_TLS=true`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM` |
| Images | `CLOUDINARY_URL` (empty = local), `UPLOAD_DIR=uploads` |
| Weather | `WEATHER_API_URL=https://api.open-meteo.com/v1/forecast`, `WEATHER_TIMEOUT_SECONDS=5`, `WEATHER_CACHE_TTL=1800`, `WEATHER_BACKUP_TTL=21600` |
| Circuit breaker | `BREAKER_FAILURE_THRESHOLD=5`, `BREAKER_OPEN_SECONDS=60` |
| Storm | `STORM_CHECK_INTERVAL_SECONDS=1800`, `STORM_WIND_KMH=60`, `STORM_PRECIPITATION_MM=20`, `STORM_DEDUP_TTL=86400` |
| Cache | `POPULAR_TRAILS_TTL=600`, `TOP_AUTHORS_TTL=600` |
| Seed | `ADMIN_EMAIL=admin@drs.rs`, `ADMIN_PASSWORD=Admin123!` |

`config.py`: a `Config` class that reads all of these via `os.getenv` (after `load_dotenv()`), with proper types (`int`, `bool`, `timedelta` for JWT). Plus `MAX_CONTENT_LENGTH = 5 MB`. No secrets in code.

## 5. `extensions.py` and `create_app()`

`extensions.py` creates the shared instances: `db`, `migrate`, `jwt`, `cors`, `socketio`, and `redis_client`. `redis_client` is a small proxy object with an `init(url)` method (creates `redis.Redis.from_url(url, decode_responses=True)`) and a `__getattr__` that forwards calls, so everyone can do `from app.extensions import redis_client` at the top of a file.

`create_app(config_class=Config)`, in order:
1. load the config
2. `db.init_app`, `migrate.init_app`, `jwt.init_app`
3. `redis_client.init(REDIS_URL)`
4. `cors.init_app(app, resources={r"/api/*": {"origins": CLIENT_URL}})`
5. `socketio.init_app(app, cors_allowed_origins=CLIENT_URL, message_queue=REDIS_URL, async_mode="eventlet")` (the Redis queue lets worker processes emit and allows multiple instances)
6. `register_error_handlers(app)`, JWT callbacks from `utils/auth.py`
7. `register_blueprints(app)` (all under `/api`)
8. import `app.sockets` (registers handlers), register CLI commands
9. `GET /api/health` → `{"status": "ok"}` (also pings the database and Redis)

`run.py`: `socketio.run(app, host="0.0.0.0", port=5000, debug=True)`. `wsgi.py`: exposes `app` for gunicorn.

## 6. Shared infrastructure (`utils/`, `sockets/`)

**`utils/errors.py`**
- `ApiError(status, code, message, fields=None, **extra)`; `extra` goes directly into the `error` object (e.g. `remaining_attempts`, `retry_after_seconds`)
- shortcuts: `validation_error(fields)`, `not_found()`, `forbidden()`, `not_implemented()`
- handlers for `ApiError`, `HTTPException` (mapped to the codes in API.md, section 1) and unhandled exceptions (500, `INTERNAL_ERROR`, logs the stack trace)
- the response is always `{"error": {"code", "message", "fields", ...}}`

**`utils/auth.py`**
- `issue_token(user)` → `create_access_token(identity=str(user.id))`. **The role is not put in the token** (it changes when an admin approves a request); it is always read from the database.
- `user_lookup_loader` → `current_user` is the `User` from the database
- `token_in_blocklist_loader` checks the Redis key `jwt:blocklist:<jti>`
- all JWT error loaders return `401 UNAUTHORIZED` in the `errors.py` format
- decorator `role_required(*roles)`: includes `jwt_required()`, admins pass everywhere, otherwise `403 FORBIDDEN`
- a docstring at the top with examples: `@jwt_required()`, `@jwt_required(optional=True)`, `@role_required(Role.AUTHOR)`

**`utils/pagination.py`**: `paginate(select_stmt, serialize)` → `{items, page, per_page, total}`, `per_page` max 100, default 20.

**`utils/validation.py`**: small helpers that collect errors into a `fields` dict and at the end raise `validation_error(fields)`: required field, email format, enum value, number in range, date (ISO, not in the future), string length. No external libraries.

**`sockets/__init__.py`**: the `connect` handler reads `auth.token`, decodes the JWT (`decode_token`), checks the blocklist and that the user exists. If anything is wrong → `ConnectionRefusedError("unauthorized")`. Otherwise `join_room("user:<id>")` and, for admins, `join_room("admins")`.

**`sockets/emit.py`**: `user_room(id)`, `ADMINS_ROOM`, `emit_to_user(user_id, event, payload)`, `emit_to_admins(event, payload)`. If the process called `create_app()`, it uses the main `socketio`; otherwise it creates `SocketIO(message_queue=REDIS_URL)` for emitting only (for a worker without the app).

## 7. Models

Implement **exactly as in `docs/MODEL.md`**: table and column names, types, nullability, defaults, FKs with `ondelete`, CHECK and UNIQUE constraints, indexes, and the partial unique index on `role_requests`.

- Flask-SQLAlchemy, classic `db.Column` style.
- `base.py`: `utcnow()`, `TimestampMixin` (`created_at`), `enum_column(EnumCls, **kw)` = `db.Enum(EnumCls, native_enum=False, values_callable=lambda e: [m.value for m in e], length=32, validate_strings=True)`.
- `enums.py`: `str` enum classes from MODEL.md, section 4.
- Relationships where useful: `User.trails`, `User.role_requests`, `Trail.author`, `Trail.mountain_range`, `Trail.steps` (ordered by `position`, `cascade="all, delete-orphan"`), `Comment.user`, `Transit.user`, `Transit.trail`. Use `passive_deletes=True` together with `ondelete="CASCADE"`.
- Every model has a `to_dict()` that returns **exactly the shape from API.md, section 2** (without computed fields such as `average_rating`; the routes add those). `User` also has `to_summary()` (UserSummary).
- A comment at the top of each file naming its owner.
- `models/__init__.py` imports all models (so Alembic sees them).

Then `flask db init` and `flask db migrate -m "initial schema"`. **Review the generated migration** (Alembic sometimes misses CHECK constraints or the partial index; add them by hand if missing), then `flask db upgrade` against the local Postgres from docker-compose.dev.yml.

## 8. Blueprints and stub routes

- `api/__init__.py`: `register_blueprints(app)` registers everything with `url_prefix="/api"` (or a sub-prefix where it makes sense).
- **Every route from API.md** (sections 3–7) exists with the exact method and path, the correct access decorator (`jwt_required`, `jwt_required(optional=True)`, `role_required(...)`) and a body of `not_implemented()`.
- Each route's docstring: a short description, the request body and response (copied from API.md), and the related spec requirement where relevant (e.g. "invalidates the popular trails cache").
- A comment at the top of each file naming its owner.
- Exception, implement this one right away because it is trivial and the frontend needs it for forms: `GET /api/mountain-ranges` (list from the database).

## 9. Seed and CLI (`cli.py`)

`flask seed` is idempotent (safe to run multiple times):
- an admin account from `ADMIN_EMAIL` / `ADMIN_PASSWORD` (hashed password, `role=admin`)
- the mountain ranges from MODEL.md (`mountain_ranges` → Seed)

Note in the docstring: later, each person adds their own test data for the project defense (Luka users, Marko trails/ratings/comments, Milan transits and follows), in this file or as `flask seed --demo`.

## 10. Working rules (goes into the README)

- Branches: `main` is always working; work happens on `feature/<name>-<description>` (e.g. `feature/milan-weather`), merged into `main` only through a PR with at least one review.
- Migrations: `git pull` before `flask db migrate`; if two heads appear, run `flask db merge heads`. Change someone else's table only after agreeing with its owner.
- A route or JSON shape changes → first a PR to `docs/API.md`, and tell Nemanja.
- Redis keys only from API.md, section 10; a new key is added there first.
- Server-side validation is required for every route (use `utils/validation.py`).
- No secrets in code; everything comes from `.env`.

---

## 11. Verification (Claude Code goes through this at the end)

1. `docker compose -f docker-compose.dev.yml up -d` starts Postgres and Redis.
2. `pip install -r requirements.txt` succeeds in a clean venv.
3. `flask db upgrade` creates all 11 tables; in `psql`, check `\d trails` and `\d role_requests` (the CHECK constraints and the partial index are there).
4. `flask seed` twice in a row, with no error and no duplicates.
5. `python run.py` starts; `GET /api/health` → 200.
6. `flask routes` lists **every** route from API.md; none missing and none extra.
7. `GET /api/mountain-ranges` returns the seeded ranges.
8. A protected stub route without a token (e.g. `GET /api/users/me`) → 401 in the API.md error format; a public stub route (e.g. `GET /api/trails`) → 501 `NOT_IMPLEMENTED`.
9. A Socket.IO connection without a token is refused; with a token (create one manually in `flask shell` via `issue_token(admin)`) it succeeds.
10. `emit_to_user` called from a separate Python process (without `create_app`) reaches a connected client.
11. A short report: what was done, what deviated from the plan and why.
