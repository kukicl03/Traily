"""Application configuration. Every value comes from environment variables (.env)."""
import os
from datetime import timedelta

from dotenv import load_dotenv

load_dotenv()


def _int(name, default):
    return int(os.getenv(name, default))


def _float(name, default):
    return float(os.getenv(name, default))


def _bool(name, default="false"):
    return os.getenv(name, default).strip().lower() in ("1", "true", "yes", "on")


class Config:
    # Flask
    SECRET_KEY = os.getenv("SECRET_KEY")
    MAX_CONTENT_LENGTH = 5 * 1024 * 1024  # 5 MB uploads

    # Database
    SQLALCHEMY_DATABASE_URI = os.getenv("DATABASE_URL")
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # Redis
    REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")

    # JWT
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY")
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(minutes=_int("JWT_ACCESS_TOKEN_EXPIRES_MIN", 60))

    # Socket.IO: "eventlet" (default, production) or "threading" (debugging without eventlet)
    SOCKETIO_ASYNC_MODE = os.getenv("SOCKETIO_ASYNC_MODE", "eventlet")
    # Socket.IO message queue shared by all processes (workers emit through it).
    # Unset or empty -> REDIS_URL (an empty value never disables the queue by accident).
    # Only code can disable it (None), e.g. tests, so emits are delivered in-process.
    SOCKETIO_MESSAGE_QUEUE = os.getenv("SOCKETIO_MESSAGE_QUEUE") or REDIS_URL

    # Client
    CLIENT_URL = os.getenv("CLIENT_URL", "http://localhost:5173")

    # Login blocking
    LOGIN_MAX_ATTEMPTS = _int("LOGIN_MAX_ATTEMPTS", 3)
    LOGIN_LOCK_SECONDS = _int("LOGIN_LOCK_SECONDS", 900)

    # Email
    MAIL_SERVER = os.getenv("MAIL_SERVER", "")
    MAIL_PORT = _int("MAIL_PORT", 587)
    MAIL_USE_TLS = _bool("MAIL_USE_TLS", "true")
    MAIL_USERNAME = os.getenv("MAIL_USERNAME", "")
    MAIL_PASSWORD = os.getenv("MAIL_PASSWORD", "")
    MAIL_FROM = os.getenv("MAIL_FROM", "")

    # Images
    CLOUDINARY_URL = os.getenv("CLOUDINARY_URL", "")
    UPLOAD_DIR = os.getenv("UPLOAD_DIR", "uploads")

    # Weather
    WEATHER_API_URL = os.getenv("WEATHER_API_URL", "https://api.open-meteo.com/v1/forecast")
    WEATHER_TIMEOUT_SECONDS = _float("WEATHER_TIMEOUT_SECONDS", 5)
    WEATHER_CACHE_TTL = _int("WEATHER_CACHE_TTL", 1800)
    WEATHER_BACKUP_TTL = _int("WEATHER_BACKUP_TTL", 21600)

    # Circuit breaker
    BREAKER_FAILURE_THRESHOLD = _int("BREAKER_FAILURE_THRESHOLD", 5)
    BREAKER_OPEN_SECONDS = _int("BREAKER_OPEN_SECONDS", 60)

    # Transits: upper bound for duration_minutes (default one week). The spec sets no limit;
    # this keeps values sane and inside the Postgres INTEGER column.
    TRANSIT_MAX_DURATION_MIN = _int("TRANSIT_MAX_DURATION_MIN", 10080)

    # Storm worker
    STORM_CHECK_INTERVAL_SECONDS = _int("STORM_CHECK_INTERVAL_SECONDS", 1800)
    STORM_WIND_KMH = _float("STORM_WIND_KMH", 60)
    STORM_PRECIPITATION_MM = _float("STORM_PRECIPITATION_MM", 20)
    STORM_DEDUP_TTL = _int("STORM_DEDUP_TTL", 86400)

    # Cache
    POPULAR_TRAILS_TTL = _int("POPULAR_TRAILS_TTL", 600)
    TOP_AUTHORS_TTL = _int("TOP_AUTHORS_TTL", 600)

    # Seed
    ADMIN_EMAIL = os.getenv("ADMIN_EMAIL", "admin@drs.rs")
    ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD")
