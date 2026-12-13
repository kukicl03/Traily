"""weather_service: cache keys and TTLs, stale/unavailable fallback, circuit breaker.

Open-Meteo is mocked with `responses`; breaker time states are set up through Redis keys
(never by sleeping).
"""
import json

import pytest
import redis
import requests
import responses

from app.services import weather_service as ws
from tests.conftest import TEST_WEATHER_API_URL, TestConfig
from tests.factories import open_meteo_payload

LAT, LON = 43.28781, 22.69642  # -> "43.29:22.70"


def _fail_api(mocked_weather, status=503):
    mocked_weather.replace(responses.GET, TEST_WEATHER_API_URL, status=status)


def _store_backup(redis_conn, payload=None):
    payload = payload or {"fetched_at": "2026-12-10T08:00:00+00:00",
                          "current": {"temperature_c": 1.0}, "daily": [], "hourly_24h": []}
    redis_conn.set(ws.backup_key(LAT, LON), json.dumps(payload))
    return payload


# --- keys -------------------------------------------------------------------------------

@pytest.mark.parametrize("lat, lon, expected", [
    (43.28781, 22.69642, "43.29:22.70"),
    (43.284, 22.696, "43.28:22.70"),
    (-0.001, 0.004, "0.00:0.00"),      # "-0.00" is normalized to "0.00"
    (-0.004, -0.0, "0.00:0.00"),
    (-12.345678, -77.0, "-12.35:-77.00"),
    ("44.1", "20", "44.10:20.00"),
])
def test_coordinate_rounding(lat, lon, expected):
    assert ws.fresh_key(lat, lon) == f"weather:{expected}"
    assert ws.backup_key(lat, lon) == f"weather:backup:{expected}"


def test_nearby_summits_share_one_cache_entry():
    assert ws.fresh_key(43.2861, 22.6981) == ws.fresh_key(43.2899, 22.7049)


# --- live fetch and caching -------------------------------------------------------------

def test_live_fetch_maps_response_and_writes_both_keys(mocked_weather, redis_conn):
    forecast = ws.get_forecast(LAT, LON)

    assert forecast["status"] == "live"
    assert forecast["current"] == {"temperature_c": -3.4, "wind_kmh": 41.0,
                                   "precipitation_mm": 0.2, "visibility_m": 8000}
    # Three days, today (index 0) is skipped.
    assert [d["date"] for d in forecast["daily"]] == ["2026-12-11", "2026-12-12", "2026-12-13"]
    assert forecast["daily"][0] == {"date": "2026-12-11", "temperature_min_c": -8.0,
                                    "temperature_max_c": -1.0, "precipitation_mm": 1.0,
                                    "wind_max_kmh": 41.0, "weather_code": 72}
    assert len(forecast["hourly_24h"]) == 24
    assert forecast["fetched_at"]

    fresh_ttl = redis_conn.ttl(ws.fresh_key(LAT, LON))
    backup_ttl = redis_conn.ttl(ws.backup_key(LAT, LON))
    assert TestConfig.WEATHER_CACHE_TTL - 5 <= fresh_ttl <= TestConfig.WEATHER_CACHE_TTL
    assert TestConfig.WEATHER_BACKUP_TTL - 5 <= backup_ttl <= TestConfig.WEATHER_BACKUP_TTL
    cached = json.loads(redis_conn.get(ws.fresh_key(LAT, LON)))
    assert cached == json.loads(redis_conn.get(ws.backup_key(LAT, LON)))
    assert "status" not in cached
    assert len(cached["hourly_24h"]) == 24


def test_request_has_timeout_and_expected_params(mocked_weather):
    ws.get_forecast(LAT, LON)

    assert len(mocked_weather.calls) == 1
    request = mocked_weather.calls[0].request
    assert request.req_kwargs["timeout"] == TestConfig.WEATHER_TIMEOUT_SECONDS
    assert request.params["latitude"] == str(LAT)
    assert request.params["longitude"] == str(LON)
    assert request.params["forecast_days"] == "4"
    assert request.params["forecast_hours"] == "24"


def test_fresh_cache_hit_skips_the_api(mocked_weather):
    first = ws.get_forecast(LAT, LON)
    second = ws.get_forecast(43.2851, 22.6951)  # same rounded summit

    assert len(mocked_weather.calls) == 1
    assert second == first
    assert second["status"] == "live"


def test_public_shape_strips_hourly(mocked_weather, db_session):
    from tests.factories import make_trail, make_user

    trail = make_trail(make_user(), peak_latitude=LAT, peak_longitude=LON)
    db_session.commit()

    result = ws.get_trail_weather(trail.id)

    assert set(result) == {"fetched_at", "current", "daily", "status"}
    assert result["status"] == "live"


def test_get_trail_weather_unknown_trail_raises_404():
    from app.utils.errors import ApiError

    with pytest.raises(ApiError) as exc:
        ws.get_trail_weather(999_999)
    assert exc.value.status == 404


# --- API failure fallback ---------------------------------------------------------------

@pytest.mark.parametrize("failure", [
    {"status": 500},
    {"status": 429},
    {"body": requests.ConnectTimeout("timed out")},
    {"body": requests.ConnectionError("refused")},
    {"body": "not json", "status": 200},
    {"json": {"current": {}}, "status": 200},                          # missing fields
    {"json": open_meteo_payload(days=2), "status": 200},              # too few days
])
def test_api_failure_serves_backup_as_stale(mocked_weather, redis_conn, failure):
    mocked_weather.replace(responses.GET, TEST_WEATHER_API_URL, **failure)
    backup = _store_backup(redis_conn)

    forecast = ws.get_forecast(LAT, LON)

    assert forecast == {**backup, "status": "stale"}
    assert redis_conn.get(ws.BREAKER_FAILURES_KEY) == "1"
    assert not redis_conn.exists(ws.fresh_key(LAT, LON))


def test_api_failure_without_backup_is_unavailable(mocked_weather, redis_conn):
    _fail_api(mocked_weather)

    forecast = ws.get_forecast(LAT, LON)

    assert forecast == {"status": "unavailable", "fetched_at": None, "current": None,
                        "daily": None}


def test_invalid_json_in_cache_is_ignored(mocked_weather, redis_conn):
    redis_conn.set(ws.fresh_key(LAT, LON), "{not json")

    forecast = ws.get_forecast(LAT, LON)

    assert forecast["status"] == "live"
    assert len(mocked_weather.calls) == 1


# --- circuit breaker --------------------------------------------------------------------

def test_breaker_opens_after_threshold(mocked_weather, redis_conn):
    _fail_api(mocked_weather)
    threshold = TestConfig.BREAKER_FAILURE_THRESHOLD

    for _ in range(threshold - 1):
        ws.get_forecast(LAT, LON)
    assert not redis_conn.exists(ws.BREAKER_OPEN_KEY)

    ws.get_forecast(LAT, LON)
    assert redis_conn.exists(ws.BREAKER_OPEN_KEY)
    assert 0 < redis_conn.ttl(ws.BREAKER_OPEN_KEY) <= TestConfig.BREAKER_OPEN_SECONDS
    assert int(redis_conn.get(ws.BREAKER_FAILURES_KEY)) == threshold
    assert redis_conn.ttl(ws.BREAKER_FAILURES_KEY) > 0  # safety TTL, never lingers forever

    # Open: no more API calls, the backup is served.
    backup = _store_backup(redis_conn)
    forecast = ws.get_forecast(LAT, LON)
    assert len(mocked_weather.calls) == threshold
    assert forecast == {**backup, "status": "stale"}


def test_open_breaker_without_backup_is_unavailable(mocked_weather, redis_conn):
    redis_conn.set(ws.BREAKER_OPEN_KEY, "1", ex=60)

    forecast = ws.get_forecast(LAT, LON)

    assert forecast["status"] == "unavailable"
    assert len(mocked_weather.calls) == 0


def test_open_breaker_still_serves_fresh_cache(mocked_weather, redis_conn):
    ws.get_forecast(LAT, LON)
    redis_conn.set(ws.BREAKER_OPEN_KEY, "1", ex=60)

    assert ws.get_forecast(LAT, LON)["status"] == "live"
    assert len(mocked_weather.calls) == 1


def _half_open(redis_conn):
    """Open period expired: open key gone, failures still at the threshold."""
    redis_conn.set(ws.BREAKER_FAILURES_KEY, TestConfig.BREAKER_FAILURE_THRESHOLD)
    redis_conn.delete(ws.BREAKER_OPEN_KEY)


def test_half_open_allows_a_single_probe(redis_conn):
    _half_open(redis_conn)

    assert ws._breaker_allows_call() is True    # wins the probe lock
    assert ws._breaker_allows_call() is False   # everyone else waits
    assert redis_conn.ttl(ws.BREAKER_PROBE_KEY) > 0


def test_half_open_probe_lock_held_elsewhere_means_no_call(mocked_weather, redis_conn):
    _half_open(redis_conn)
    redis_conn.set(ws.BREAKER_PROBE_KEY, "1", ex=10)  # another worker is probing
    backup = _store_backup(redis_conn)

    forecast = ws.get_forecast(LAT, LON)

    assert len(mocked_weather.calls) == 0
    assert forecast == {**backup, "status": "stale"}


def test_successful_probe_closes_breaker(mocked_weather, redis_conn):
    _half_open(redis_conn)

    forecast = ws.get_forecast(LAT, LON)

    assert forecast["status"] == "live"
    assert len(mocked_weather.calls) == 1
    for key in (ws.BREAKER_FAILURES_KEY, ws.BREAKER_OPEN_KEY, ws.BREAKER_PROBE_KEY):
        assert not redis_conn.exists(key)


def test_failed_probe_reopens_breaker(mocked_weather, redis_conn):
    _half_open(redis_conn)
    _fail_api(mocked_weather)

    forecast = ws.get_forecast(LAT, LON)

    assert forecast["status"] == "unavailable"
    assert len(mocked_weather.calls) == 1
    assert redis_conn.exists(ws.BREAKER_OPEN_KEY)
    assert not redis_conn.exists(ws.BREAKER_PROBE_KEY)  # released for the next half-open
    assert int(redis_conn.get(ws.BREAKER_FAILURES_KEY)) == TestConfig.BREAKER_FAILURE_THRESHOLD + 1

    ws.get_forecast(LAT, LON)  # open again: no call
    assert len(mocked_weather.calls) == 1


def test_success_resets_failure_count(mocked_weather, redis_conn):
    redis_conn.set(ws.BREAKER_FAILURES_KEY, TestConfig.BREAKER_FAILURE_THRESHOLD - 1)

    ws.get_forecast(LAT, LON)

    assert not redis_conn.exists(ws.BREAKER_FAILURES_KEY)


# --- invalidation -----------------------------------------------------------------------

def test_invalidate_weather_deletes_both_keys(mocked_weather, redis_conn):
    ws.get_forecast(LAT, LON)
    other = ws.fresh_key(44.0, 20.0)
    redis_conn.set(other, "{}")

    ws.invalidate_weather(43.2851, 22.6951)  # same rounded coordinates

    assert not redis_conn.exists(ws.fresh_key(LAT, LON))
    assert not redis_conn.exists(ws.backup_key(LAT, LON))
    assert redis_conn.exists(other)


# --- Redis failures ---------------------------------------------------------------------

class _BrokenRedis:
    """Every Redis command fails, like a Redis outage."""

    def __getattr__(self, name):
        def fail(*args, **kwargs):
            raise redis.ConnectionError("Redis is down")
        return fail


def test_redis_down_never_raises(mocked_weather, monkeypatch):
    from app.extensions import redis_client

    monkeypatch.setattr(redis_client, "_client", _BrokenRedis())

    forecast = ws.get_forecast(LAT, LON)  # breaker treated as closed, API called, cache skipped
    assert forecast["status"] == "live"
    assert len(mocked_weather.calls) == 1

    ws.invalidate_weather(LAT, LON)  # must not raise either


def test_redis_down_and_api_down_is_unavailable(mocked_weather, monkeypatch):
    from app.extensions import redis_client

    monkeypatch.setattr(redis_client, "_client", _BrokenRedis())
    _fail_api(mocked_weather)

    assert ws.get_forecast(LAT, LON)["status"] == "unavailable"
