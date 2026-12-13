"""Shared pytest setup: test config, safety guard and fixtures.

Tests run against a real PostgreSQL test database and a real Redis DB index (never SQLite).
Both come from environment variables with localhost defaults:

- TEST_DATABASE_URL  default postgresql+psycopg2://drs:drs@localhost:5432/drs_test
- TEST_REDIS_URL     default redis://localhost:6379/15

Every test ends with TRUNCATE of all tables and FLUSHDB of the test Redis DB, so the session
is aborted (safety guard) unless the targets are clearly test-only:
- the database name must contain "test" and must not be the DATABASE_URL database;
- the Redis DB index must not be 0 and not the same (host, port, db) as REDIS_URL.
Loopback spellings (localhost, 127.0.0.1, ::1) count as the same host.
"""
import logging
import os

import pytest
import redis
import responses
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url

from app.config import Config

TEST_DATABASE_URL = os.getenv(
    "TEST_DATABASE_URL", "postgresql+psycopg2://drs:drs@localhost:5432/drs_test")
TEST_REDIS_URL = os.getenv("TEST_REDIS_URL", "redis://localhost:6379/15")
TEST_WEATHER_API_URL = "http://weather.test/v1/forecast"  # dummy, every call is mocked


class TestConfig(Config):
    """Overrides everything the tests depend on, so values from a local .env do not leak in."""

    TESTING = True
    SECRET_KEY = "test-secret-key"
    JWT_SECRET_KEY = "test-jwt-secret-key-that-is-long-enough-for-hs256"
    SQLALCHEMY_DATABASE_URI = TEST_DATABASE_URL
    REDIS_URL = TEST_REDIS_URL
    SOCKETIO_ASYNC_MODE = "threading"  # no eventlet in tests
    SOCKETIO_MESSAGE_QUEUE = None      # emits are delivered in-process (socketio.test_client)
    CLIENT_URL = "http://client.test"
    CLOUDINARY_URL = ""
    MAIL_SERVER = ""

    WEATHER_API_URL = TEST_WEATHER_API_URL
    WEATHER_TIMEOUT_SECONDS = 2
    WEATHER_CACHE_TTL = 1800
    WEATHER_BACKUP_TTL = 21600
    BREAKER_FAILURE_THRESHOLD = 3
    BREAKER_OPEN_SECONDS = 60

    TRANSIT_MAX_DURATION_MIN = 10080


# --- safety guard -------------------------------------------------------------------------

_LOOPBACK = {"localhost", "127.0.0.1", "::1", "[::1]"}


def _host(host):
    """Normalize a host name; every loopback spelling counts as the same host."""
    host = (host or "localhost").lower()
    return "localhost" if host in _LOOPBACK else host


def _same_database(url_a, url_b):
    a, b = make_url(url_a), make_url(url_b)
    return ((_host(a.host), a.port or 5432, a.database)
            == (_host(b.host), b.port or 5432, b.database))


def _redis_target(url):
    """(host, port, db) of a Redis URL; db defaults to 0."""
    kw = redis.connection.parse_url(url)
    return _host(kw.get("host")), int(kw.get("port") or 6379), int(kw.get("db") or 0)


def _same_redis(url_a, url_b):
    return _redis_target(url_a) == _redis_target(url_b)


def _unsafe_reason():
    """Why the configured targets are not safe to wipe, or None if they are."""
    db_url = make_url(TEST_DATABASE_URL)
    if not db_url.drivername.startswith("postgresql"):
        return f"TEST_DATABASE_URL must be PostgreSQL (got {db_url.drivername!r})."
    if "test" not in (db_url.database or ""):
        return f"Test database name must contain 'test' (got {db_url.database!r})."
    dev_url = os.getenv("DATABASE_URL")
    if dev_url and _same_database(TEST_DATABASE_URL, dev_url):
        return "TEST_DATABASE_URL points at the same database as DATABASE_URL."

    if _redis_target(TEST_REDIS_URL)[2] == 0:
        return "TEST_REDIS_URL must use a Redis DB index other than 0."
    dev_redis = os.getenv("REDIS_URL")
    if dev_redis and _same_redis(TEST_REDIS_URL, dev_redis):
        return "TEST_REDIS_URL points at the same Redis DB as REDIS_URL."
    return None


def pytest_sessionstart(session):
    reason = _unsafe_reason()
    if reason:
        pytest.exit(f"Refusing to run tests (they truncate the DB and flush Redis): {reason}",
                    returncode=3)


# --- app / database -----------------------------------------------------------------------

def _ensure_test_database():
    """CREATE DATABASE <test db> if it does not exist (via the `postgres` maintenance DB)."""
    url = make_url(TEST_DATABASE_URL)
    engine = create_engine(url.set(database="postgres"), isolation_level="AUTOCOMMIT")
    try:
        with engine.connect() as conn:
            exists = conn.scalar(text("SELECT 1 FROM pg_database WHERE datname = :name"),
                                 {"name": url.database})
            if not exists:
                quoted = conn.dialect.identifier_preparer.quote(url.database)
                conn.execute(text(f"CREATE DATABASE {quoted}"))
    finally:
        engine.dispose()


@pytest.fixture(scope="session")
def app():
    reason = _unsafe_reason()  # defence in depth, pytest_sessionstart already checked
    if reason:
        pytest.exit(reason, returncode=3)

    _ensure_test_database()

    from flask_migrate import upgrade

    from app import create_app

    application = create_app(TestConfig)
    with application.app_context():
        upgrade()  # also exercises the Alembic migrations
    # Alembic's fileConfig() disables every logger that already exists; re-enable ours so
    # log output (and caplog) keeps working.
    for name, logger in logging.root.manager.loggerDict.items():
        if name.startswith("app") and isinstance(logger, logging.Logger):
            logger.disabled = False
    yield application


@pytest.fixture(autouse=True)
def _app_context(app):
    """Every test runs inside an app context (services read current_app.config).

    Test-client requests reuse this context, so the test and the request share db.session.
    """
    with app.app_context():
        yield


@pytest.fixture(scope="session")
def _test_redis():
    """Dedicated client for TEST_REDIS_URL, used only for cleanup.

    The flush never goes through app.extensions.redis_client, whose URL depends on whichever
    create_app() ran last.
    """
    client = redis.Redis.from_url(TEST_REDIS_URL)
    kw = client.connection_pool.connection_kwargs
    target = (_host(kw.get("host")), int(kw.get("port") or 6379), int(kw.get("db") or 0))
    assert target == _redis_target(TEST_REDIS_URL) and target[2] != 0, target
    yield client
    client.close()


@pytest.fixture(autouse=True)
def _clean(app, _app_context, _test_redis):
    """After each test: empty every table and the test Redis DB.

    TRUNCATE instead of a rolled-back transaction, because services call db.session.commit().
    """
    yield
    from app.extensions import db

    db.session.remove()
    assert _same_database(str(db.engine.url), TEST_DATABASE_URL), db.engine.url
    tables = ", ".join(f'"{t.name}"' for t in db.metadata.sorted_tables)
    with db.engine.begin() as conn:
        conn.execute(text(f"TRUNCATE {tables} RESTART IDENTITY CASCADE"))
    _test_redis.flushdb()


@pytest.fixture
def client(app):
    return app.test_client()


@pytest.fixture
def db_session(app):
    from app.extensions import db

    return db.session


@pytest.fixture
def redis_conn(app):
    from app.extensions import redis_client

    return redis_client


# --- users and tokens ---------------------------------------------------------------------

@pytest.fixture
def user(db_session):
    from app.models.enums import Role
    from tests.factories import make_user

    u = make_user(role=Role.HIKER)
    db_session.commit()
    return u


@pytest.fixture
def author(db_session):
    from app.models.enums import Role
    from tests.factories import make_user

    u = make_user(role=Role.AUTHOR)
    db_session.commit()
    return u


@pytest.fixture
def admin(db_session):
    from app.models.enums import Role
    from tests.factories import make_user

    u = make_user(role=Role.ADMIN)
    db_session.commit()
    return u


@pytest.fixture
def auth_headers(app):
    """auth_headers(user) -> {"Authorization": "Bearer <token>"} (no login route needed)."""
    from app.utils.auth import issue_token

    def _headers(u):
        return {"Authorization": f"Bearer {issue_token(u)}"}

    return _headers


# --- Socket.IO emits ----------------------------------------------------------------------

@pytest.fixture
def emitted(monkeypatch):
    """Records emit_to_user / emit_to_admins calls instead of sending them.

    Each entry: {"to": "user" | "admins", "user_id", "event", "payload"}.
    """
    calls = []

    def fake_emit_to_user(user_id, event, payload):
        calls.append({"to": "user", "user_id": user_id, "event": event, "payload": payload})

    def fake_emit_to_admins(event, payload):
        calls.append({"to": "admins", "user_id": None, "event": event, "payload": payload})

    # Patch where the helpers are imported (from-imports bind the name at import time).
    monkeypatch.setattr("app.services.notification_service.emit_to_user", fake_emit_to_user)
    monkeypatch.setattr("app.sockets.emit.emit_to_user", fake_emit_to_user)
    monkeypatch.setattr("app.sockets.emit.emit_to_admins", fake_emit_to_admins)
    return calls


# --- weather API --------------------------------------------------------------------------

@pytest.fixture
def mocked_weather():
    """responses.RequestsMock with a valid Open-Meteo answer on the dummy WEATHER_API_URL.

    Unregistered URLs raise ConnectionError, so no test can reach the real network.
    Use `mocked_weather.replace(...)` to make the API fail.
    """
    from tests.factories import open_meteo_payload

    with responses.RequestsMock(assert_all_requests_are_fired=False) as rsps:
        rsps.add(responses.GET, TEST_WEATHER_API_URL, json=open_meteo_payload())
        yield rsps
