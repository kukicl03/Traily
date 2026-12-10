"""Owner: Milan. Summit weather from the public API (Open-Meteo), called only by the Engine.

To do (spec §3.6): every call has a timeout (WEATHER_TIMEOUT_SECONDS) and goes through a circuit
breaker whose state lives in Redis (`breaker:weather:failures`, `breaker:weather:open`,
`breaker:weather:probe`) so it is shared by all workers. Cache key = summit coordinates rounded to
2 decimals: `weather:<lat2>:<lon2>` (TTL WEATHER_CACHE_TTL) plus `weather:backup:<lat2>:<lon2>`
(TTL WEATHER_BACKUP_TTL). When the breaker is open serve the backup flagged `stale`, or
`unavailable`. Never invalidate manually except via `invalidate_weather(lat, lon)` when a trail's
summit coordinates change.
"""
