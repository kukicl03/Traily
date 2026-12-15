# Demo trails (local development only)

22 trails in all 12 seeded mountain ranges, written through the real Engine API. **Not verified
trail information:** place names, photographs and heights of named peaks are real; lengths,
ascents, durations, steps, ratings, comments, crossings and approximate coordinates are made up. Every demo trail says so
at the end of its equipment text. One trail has no photograph on purpose (fallback surface).

PowerShell, from `frontend/`, with the Engine running:

```powershell
$env:DEMO_AUTHOR_EMAIL = '<existing author or admin>'
$env:DEMO_AUTHOR_PASSWORD = '<password>'
npm run demo:seed
npm run demo:clear
```

`DEMO_HIKERS="email:password,email:password"` is optional: existing hikers who add ratings, favourites,
follows, transits and comments. The script refuses any Engine that is not on this machine and skips
trails that exist; `details.mjs` (longer steps, comments, crossings with a photograph) is written only
where it is missing, so a second run changes nothing. Most trails have no comments on purpose.
`demo:clear` deletes only trails that carry the demo mark.

Photographs are loaded from Wikimedia Commons (internet needed). Authors and licences:
`src/content/demoTrailPhotos.json`, shown in the footer of development builds only. If a production
build is ever shown with this data, show those credits there too.

## Seeing the three weather states

The forecast always comes from the real Engine. Its Redis keys (`backend/app/services/weather_service.py`)
decide the state; no code changes. Example for Midžor, whose coordinates round to `43.40:22.68`. Open
the page once first, so that the backup copy exists.

Stale: open the circuit breaker for 10 minutes, then drop the fresh copy and reload the page.

```powershell
docker exec traily-redis-1 redis-cli SET breaker:weather:open 1 EX 600
docker exec traily-redis-1 redis-cli DEL weather:43.40:22.68
```

Unavailable: drop the backup copy too and reload.

```powershell
docker exec traily-redis-1 redis-cli DEL weather:backup:43.40:22.68
```

Live again: close the breaker and press "Proveri ponovo" or reload.

```powershell
docker exec traily-redis-1 redis-cli DEL breaker:weather:open
```
