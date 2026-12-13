"""Owner: Milan. Summit weather (API.md, section 7).

Routes stay thin: cache, circuit breaker and the API call live in services/weather_service.py.
"""
from flask import Blueprint

from app.services import weather_service

bp = Blueprint("weather", __name__)


@bp.get("/trails/<int:trail_id>/weather")
def trail_weather(trail_id):
    """Response: Weather {status: live | stale | unavailable, fetched_at, current, daily}.
    HTTP is always 200 unless the trail does not exist (404).
    Goes through the Redis cache (`weather:<lat2>:<lon2>`, backup `weather:backup:<lat2>:<lon2>`),
    a request timeout and the circuit breaker (spec §3.6.2). Weather failures must never
    break the trail page.
    """
    return weather_service.get_trail_weather(trail_id)
