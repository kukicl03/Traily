# DRS-TIM2

A platform for sharing mountain hiking trails, logging trail crossings and showing summit weather
(university project for *Distribuirani računarski sistemi*). Full documentation is in [`docs/`](docs/):
[spec](docs/SPEC.md), [API contract](docs/API.md), [data model](docs/MODEL.md), [setup plan](docs/PLAN.md).

## Who owns what

| Area | Owner |
|---|---|
| Auth, users, images, author role requests, admin users, email | 🟦 Luka (`@kukicl03`) |
| Trails, mountain ranges, ratings, favorites, comments, authors, stats/PDF report, cache | 🟩 Marko (`@roksandicm`) |
| Transits, following, weather + circuit breaker, notifications, storm worker | 🟧 Milan (`@milanmilosev1`) |
| Frontend (React + Vite) | Nemanja (`@nemanjavuksa`) |

See [`.github/CODEOWNERS`](.github/CODEOWNERS) for the exact files.

## Running the backend (development)

```bash
docker compose -f docker-compose.dev.yml up -d   # Postgres 16 + Redis 7
cd backend
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env              # then set SECRET_KEY and JWT_SECRET_KEY
flask db upgrade
flask seed                        # admin (ADMIN_EMAIL / ADMIN_PASSWORD) + mountain ranges
python run.py                     # http://localhost:5000/api/health
```

Production-style server: `gunicorn -k eventlet -w 1 -b 0.0.0.0:5000 wsgi:app`.

Useful commands: `flask routes` (all routes), `flask db migrate -m "..."` (new migration).

For image uploads, set `CLOUDINARY_URL` in the backend environment as
`cloudinary://<api_key>:<api_secret>@<cloud_name>`. `POST /api/uploads/images` returns a URL
that the client can pass to `PUT /api/users/me` as `profile_image_url`.

## Testing

```bash
docker compose -f docker-compose.dev.yml up -d   # tests use the same Postgres + Redis
cd backend
pip install -r requirements-dev.txt
pytest                                           # or: pytest --cov=app
```

Tests run against real PostgreSQL and Redis (never SQLite). The first run creates the test
database and applies the Alembic migrations. Targets come from environment variables:

| Variable | Default |
|---|---|
| `TEST_DATABASE_URL` | `postgresql+psycopg2://drs:drs@localhost:5432/drs_test` |
| `TEST_REDIS_URL` | `redis://localhost:6379/15` |

After every test all tables are truncated and the Redis DB is flushed, so a **safety guard**
aborts the run unless the database name contains `test` and differs from `DATABASE_URL`, and
the Redis DB index is not `0` and differs from `REDIS_URL`. The weather API is always mocked
(`responses`), so tests never touch the network. Tests also run Socket.IO without a message
queue, so emits are delivered in-process (in the app, `SOCKETIO_MESSAGE_QUEUE` unset or empty
means "use `REDIS_URL`"; the queue can only be turned off in code, as the tests do). Fixtures (`client`, `user`, `author`, `admin`,
`auth_headers`, `emitted`, `mocked_weather`, ...) are in `backend/tests/conftest.py` and the
factories in `backend/tests/factories.py`. CI runs the suite on every PR that touches `backend/`.

## Workers

Run each implemented worker as a separate process from `backend/`:

| Worker | Command | Owner |
|---|---|---|
| Storm check | `python -m app.workers.storm_worker` | Milan |
| Email | `python -m app.workers.email_worker` | Luka |
| PDF report | `python -m app.workers.report_worker` | Marko |

For role decision and trail comment emails, run `flask db upgrade`, configure `MAIL_SERVER`, `MAIL_PORT`,
`MAIL_FROM` and the applicable `MAIL_USE_TLS`, `MAIL_USERNAME` and `MAIL_PASSWORD` settings,
then start the email worker. Pending jobs are stored in PostgreSQL. Temporary SMTP failures
are retried after one minute. If the worker stops after SMTP accepts a message but before
PostgreSQL records completion, the message may be sent again on restart.

## Working rules

- `main` always works. Work happens on `feature/<name>-<description>` branches (e.g.
  `feature/milan-weather`) and is merged into `main` only through a PR with at least one review.
- Migrations: `git pull` before `flask db migrate`; if two heads appear, run `flask db merge heads`.
  Change someone else's table only after agreeing with its owner.
- A route or JSON shape changes → first a PR to `docs/API.md`, and tell Nemanja.
- Redis keys only from `docs/API.md`, section 10; a new key is added there first.
- Server-side validation is required for every route (use `app/utils/validation.py`).
- No secrets in code; everything comes from `.env` (never committed).
