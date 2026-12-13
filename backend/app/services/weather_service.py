"""Owner: Milan. Summit weather from the public API (Open-Meteo), called only by the Engine.

Spec §3.6, API.md sections 2 (`Weather`), 7 and 10.

Cache (Redis), key = summit coordinates rounded to 2 decimals (`<lat2>:<lon2>`), so trails that
share a summit share one entry:
- `weather:<lat2>:<lon2>`         TTL WEATHER_CACHE_TTL (default 30 min). Fresh copy, served `live`.
- `weather:backup:<lat2>:<lon2>`  TTL WEATHER_BACKUP_TTL (default 6 h). Backup copy, served `stale`
                                  when the API is down or the circuit breaker is open.
Both are written together after every successful API call.

Invalidation strategy: none in normal operation, the entries simply expire. The only exception
is a change of a trail's summit coordinates: trail_service then calls
`invalidate_weather(old_lat, old_lon)`, which deletes both keys for the old coordinates.

The cached value also holds `hourly_24h` (next 24 h hourly data) for the storm worker; it is
stripped before the forecast is returned to the client.

Every call to the API has a timeout (WEATHER_TIMEOUT_SECONDS) and goes through the circuit
breaker below. Nothing here ever raises to the caller: weather failures (API or Redis) must not
break the trail page, so the worst case is `{"status": "unavailable", ...}`.
"""
import json
import logging
from datetime import datetime, timezone

import requests
from flask import current_app

from app.extensions import redis_client
from app.repositories.trail_repository import TrailRepository
from app.utils.errors import not_found

logger = logging.getLogger(__name__)

FRESH_PREFIX = "weather:"
BACKUP_PREFIX = "weather:backup:"

# --- circuit breaker (spec §3.6.2) ------------------------------------------------------
# State lives in Redis so every worker process shares it:
# - `breaker:weather:failures`  consecutive failures (INCR). Safety TTL so it cannot linger forever.
# - `breaker:weather:open`      exists = breaker open, TTL BREAKER_OPEN_SECONDS.
# - `breaker:weather:probe`     `SET NX EX 10` lock for the single half-open probe call.
#
# closed:    open key missing and failures < BREAKER_FAILURE_THRESHOLD -> calls go to the API.
# open:      open key exists -> no API calls; serve the backup (`stale`) or `unavailable`.
# half-open: open key expired while failures >= threshold -> only the caller that wins the
#            probe lock calls the API; everyone else is treated as open.
#            Probe success -> all three keys are deleted (closed).
#            Probe failure -> failures is incremented (still >= threshold), the open key is set
#            again and the probe lock is released (open).
BREAKER_FAILURES_KEY = "breaker:weather:failures"
BREAKER_OPEN_KEY = "breaker:weather:open"
BREAKER_PROBE_KEY = "breaker:weather:probe"
BREAKER_PROBE_TTL = 10

DAILY_DAYS = 3  # API.md: `daily` always has the next 3 days (today is not included)

_CURRENT_FIELDS = "temperature_2m,wind_speed_10m,precipitation,visibility"
_DAILY_FIELDS = ("temperature_2m_min,temperature_2m_max,precipitation_sum,"
                 "wind_speed_10m_max,weather_code")
_HOURLY_FIELDS = "weather_code,wind_speed_10m,wind_gusts_10m,precipitation"


class WeatherFetchError(Exception):
    """The weather API call failed (network, timeout, non-2xx or unexpected payload)."""


# --- keys -------------------------------------------------------------------------------

def _round(value):
    text = f"{float(value):.2f}"
    return "0.00" if text == "-0.00" else text


def _coord_key(lat, lon):
    return f"{_round(lat)}:{_round(lon)}"


def fresh_key(lat, lon):
    return f"{FRESH_PREFIX}{_coord_key(lat, lon)}"


def backup_key(lat, lon):
    return f"{BACKUP_PREFIX}{_coord_key(lat, lon)}"


# --- public API -------------------------------------------------------------------------

def get_trail_weather(trail_id):
    """GET /trails/{id}/weather: Weather for the trail's summit, 404 if the trail does not exist.

    Only the trail lookup can raise (404); the weather part never does.
    """
    trail = TrailRepository().get(trail_id)
    if trail is None:
        raise not_found("Staza ne postoji.")
    forecast = get_forecast(trail.peak_latitude, trail.peak_longitude)
    return _public(forecast)


def get_forecast(lat, lon):
    """Forecast for the given coordinates, including the internal `hourly_24h`. Never raises.

    `status` is `live` (fresh cache or a fresh API call), `stale` (backup copy) or `unavailable`.
    """
    cached = _redis_get_json(fresh_key(lat, lon))
    if cached is not None:
        return {**cached, "status": "live"}

    if not _breaker_allows_call():
        return _backup_or_unavailable(lat, lon)

    try:
        forecast = _fetch(lat, lon)
    except WeatherFetchError as exc:
        logger.warning("Weather API call failed for %s, %s: %s", lat, lon, exc)
        _breaker_failure()
        return _backup_or_unavailable(lat, lon)

    _breaker_success()
    _store(lat, lon, forecast)
    return {**forecast, "status": "live"}


def invalidate_weather(lat, lon):
    """Delete the fresh and backup forecast for these (rounded) coordinates. Never raises.

    Called by trail_service when a trail's summit coordinates change.
    """
    try:
        redis_client.delete(fresh_key(lat, lon), backup_key(lat, lon))
    except Exception:
        logger.exception("Failed to invalidate the weather cache for %s, %s", lat, lon)


# --- helpers ----------------------------------------------------------------------------

def _unavailable():
    return {"status": "unavailable", "fetched_at": None, "current": None, "daily": None}


def _public(forecast):
    """Drop internal fields so the response matches API.md `Weather` exactly."""
    return {key: value for key, value in forecast.items() if key != "hourly_24h"}


def _backup_or_unavailable(lat, lon):
    backup = _redis_get_json(backup_key(lat, lon))
    if backup is None:
        return _unavailable()
    return {**backup, "status": "stale"}


def _redis_get_json(key):
    """Cached dict or None (missing, unreadable or Redis down)."""
    try:
        raw = redis_client.get(key)
    except Exception:
        logger.exception("Redis read failed for %s", key)
        return None
    if raw is None:
        return None
    try:
        value = json.loads(raw)
    except ValueError:
        logger.warning("Ignoring invalid JSON in %s", key)
        return None
    return value if isinstance(value, dict) else None


def _store(lat, lon, forecast):
    """Write the forecast to the fresh and backup keys. Redis errors are logged and skipped."""
    config = current_app.config
    payload = json.dumps(forecast)
    try:
        pipe = redis_client.pipeline()
        pipe.set(fresh_key(lat, lon), payload, ex=config["WEATHER_CACHE_TTL"])
        pipe.set(backup_key(lat, lon), payload, ex=config["WEATHER_BACKUP_TTL"])
        pipe.execute()
    except Exception:
        logger.exception("Failed to cache the weather forecast for %s, %s", lat, lon)


# --- circuit breaker --------------------------------------------------------------------

def _breaker_allows_call():
    """True if this caller may call the API (closed, or it won the half-open probe lock).

    If Redis is unavailable the breaker is treated as closed.
    """
    try:
        if redis_client.exists(BREAKER_OPEN_KEY):
            return False
        failures = int(redis_client.get(BREAKER_FAILURES_KEY) or 0)
        if failures < current_app.config["BREAKER_FAILURE_THRESHOLD"]:
            return True
        # half-open: only one probe call across all workers. The lock must outlive the
        # request timeout, or a second probe could start while the first is still running.
        probe_ttl = max(BREAKER_PROBE_TTL,
                        int(current_app.config["WEATHER_TIMEOUT_SECONDS"]) + 5)
        return bool(redis_client.set(BREAKER_PROBE_KEY, "1", nx=True, ex=probe_ttl))
    except Exception:
        logger.exception("Redis unavailable while checking the weather circuit breaker")
        return True


def _breaker_success():
    try:
        redis_client.delete(BREAKER_FAILURES_KEY, BREAKER_OPEN_KEY, BREAKER_PROBE_KEY)
    except Exception:
        logger.exception("Failed to reset the weather circuit breaker")


def _breaker_failure():
    config = current_app.config
    threshold = config["BREAKER_FAILURE_THRESHOLD"]
    open_seconds = config["BREAKER_OPEN_SECONDS"]
    # Safety TTL: long enough to outlive the open period, short enough not to linger forever.
    failures_ttl = max(config["WEATHER_BACKUP_TTL"], open_seconds * 2)
    try:
        failures = redis_client.incr(BREAKER_FAILURES_KEY)
        redis_client.expire(BREAKER_FAILURES_KEY, failures_ttl)
        if failures >= threshold:
            redis_client.set(BREAKER_OPEN_KEY, "1", ex=open_seconds)
            redis_client.delete(BREAKER_PROBE_KEY)
            logger.warning("Weather circuit breaker opened after %s failures", failures)
    except Exception:
        logger.exception("Failed to record a weather circuit breaker failure")


# --- Open-Meteo -------------------------------------------------------------------------

def _fetch(lat, lon):
    """Call Open-Meteo and map the response to the cached forecast shape.

    Raises WeatherFetchError on a network error, timeout, non-2xx response or bad payload.
    """
    config = current_app.config
    params = {
        "latitude": lat,
        "longitude": lon,
        "timezone": "auto",
        "forecast_days": DAILY_DAYS + 1,
        "current": _CURRENT_FIELDS,
        "daily": _DAILY_FIELDS,
        "hourly": _HOURLY_FIELDS,
        "forecast_hours": 24,
    }
    try:
        response = requests.get(config["WEATHER_API_URL"], params=params,
                                timeout=config["WEATHER_TIMEOUT_SECONDS"])
        response.raise_for_status()
        body = response.json()
    except (requests.RequestException, ValueError) as exc:
        raise WeatherFetchError(str(exc)) from exc

    try:
        return _map_response(body)
    except (KeyError, TypeError, ValueError, IndexError) as exc:
        raise WeatherFetchError(f"unexpected payload: {exc!r}") from exc


def _map_response(body):
    current = body["current"]
    daily = body["daily"]
    hourly = body["hourly"]

    dates = daily["time"]
    if len(dates) < DAILY_DAYS + 1:
        raise ValueError(f"expected {DAILY_DAYS + 1} days, got {len(dates)}")
    days = [
        {
            "date": dates[i],
            "temperature_min_c": daily["temperature_2m_min"][i],
            "temperature_max_c": daily["temperature_2m_max"][i],
            "precipitation_mm": daily["precipitation_sum"][i],
            "wind_max_kmh": daily["wind_speed_10m_max"][i],
            "weather_code": daily["weather_code"][i],
        }
        for i in range(1, DAILY_DAYS + 1)  # index 0 is today
    ]

    hourly_24h = [
        {
            "time": time,
            "weather_code": hourly["weather_code"][i],
            "wind_kmh": hourly["wind_speed_10m"][i],
            "gust_kmh": hourly["wind_gusts_10m"][i],
            "precipitation_mm": hourly["precipitation"][i],
        }
        for i, time in enumerate(hourly["time"])
    ]

    return {
        "fetched_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "current": {
            "temperature_c": current["temperature_2m"],
            "wind_kmh": current["wind_speed_10m"],
            "precipitation_mm": current["precipitation"],
            "visibility_m": current["visibility"],
        },
        "daily": days,
        "hourly_24h": hourly_24h,
    }
