"""GET /api/trails/<id>/weather (API.md section 7, `Weather`)."""
import json

import responses

from app.services import weather_service as ws
from tests.conftest import TEST_WEATHER_API_URL
from tests.factories import make_trail, make_user

WEATHER_KEYS = {"status", "fetched_at", "current", "daily"}


def _trail(db_session):
    trail = make_trail(make_user(), peak_latitude=42.4378, peak_longitude=22.6911)
    db_session.commit()
    return trail


def test_unknown_trail_is_404(client, mocked_weather):
    response = client.get("/api/trails/999999/weather")

    assert response.status_code == 404
    assert response.json["error"]["code"] == "NOT_FOUND"
    assert len(mocked_weather.calls) == 0


def test_live(client, db_session, mocked_weather):
    trail = _trail(db_session)

    response = client.get(f"/api/trails/{trail.id}/weather")

    assert response.status_code == 200
    body = response.json
    assert set(body) == WEATHER_KEYS  # internal hourly_24h is not exposed
    assert body["status"] == "live"
    assert len(body["daily"]) == 3
    assert body["current"]["temperature_c"] == -3.4


def test_stale_when_api_down_and_backup_exists(client, db_session, mocked_weather, redis_conn):
    trail = _trail(db_session)
    backup = {"fetched_at": "2026-12-10T08:00:00+00:00", "current": {"temperature_c": 2.0},
              "daily": [], "hourly_24h": [{"time": "x"}]}
    redis_conn.set(ws.backup_key(trail.peak_latitude, trail.peak_longitude), json.dumps(backup))
    mocked_weather.replace(responses.GET, TEST_WEATHER_API_URL, status=503)

    response = client.get(f"/api/trails/{trail.id}/weather")

    assert response.status_code == 200
    assert response.json == {"fetched_at": backup["fetched_at"], "current": backup["current"],
                             "daily": [], "status": "stale"}


def test_unavailable_when_api_down_and_no_backup(client, db_session, mocked_weather):
    trail = _trail(db_session)
    mocked_weather.replace(responses.GET, TEST_WEATHER_API_URL, status=500)

    response = client.get(f"/api/trails/{trail.id}/weather")

    assert response.status_code == 200
    assert response.json == {"status": "unavailable", "fetched_at": None, "current": None,
                             "daily": None}


def test_no_auth_needed(client, db_session, mocked_weather):
    trail = _trail(db_session)

    assert client.get(f"/api/trails/{trail.id}/weather").status_code == 200
