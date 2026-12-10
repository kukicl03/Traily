"""Owner: Milan. Periodic severe-weather check. Run with: python -m app.workers.storm_worker

To do (spec): every STORM_CHECK_INTERVAL_SECONDS check only trails with at least one follower,
using the same weather cache and circuit breaker; skip the cycle if the API is down. Detect
thunderstorm / strong wind (>= STORM_WIND_KMH) / heavy precipitation (>= STORM_PRECIPITATION_MM),
dedupe with `storm:sent:<trail_id>:<storm_kind>:<date>` (TTL STORM_DEDUP_TTL), save a
`storm_warning` notification for each follower and emit it over WebSocket.
"""
