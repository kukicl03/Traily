// Fills (or clears) a LOCAL development database with the demo trails, only through the
// documented Engine API (docs/API.md §3, §6, §7). Safe to run again: existing trails keep their
// ratings; they only get the details (steps, comments, photo crossings) they still lack.
//
//   npm run demo:seed     npm run demo:clear
//
// Environment (never written to a file here):
//   VITE_API_URL           Engine address; `npm run` reads it from frontend/.env
//   DEMO_AUTHOR_EMAIL      an existing account that may publish trails (author or admin)
//   DEMO_AUTHOR_PASSWORD
//   DEMO_HIKERS            optional, "email:password,email:password": existing hikers who add the
//                          ratings, favourites, follows, transits and comments; without it
//                          the trails have none
import { readFile } from 'node:fs/promises'
import { demoComments, demoPhotoTransits, demoSteps } from './details.mjs'
import { DEMO_MARK, demoTrails } from './trails.mjs'

const { VITE_API_URL, DEMO_AUTHOR_EMAIL, DEMO_AUTHOR_PASSWORD, DEMO_HIKERS = '' } = process.env
const clear = process.argv.includes('--clear')

function stop(message) {
  console.error(message)
  process.exit(1)
}

if (!VITE_API_URL) stop('VITE_API_URL is not set.')
if (!DEMO_AUTHOR_EMAIL || !DEMO_AUTHOR_PASSWORD) stop('Set DEMO_AUTHOR_EMAIL and DEMO_AUTHOR_PASSWORD.')
if (!['localhost', '127.0.0.1', '[::1]'].includes(new URL(VITE_API_URL).hostname))
  stop(`Refusing ${VITE_API_URL}: demo data is only for an Engine on this machine.`)

async function call(method, path, { token, body } = {}) {
  const response = await fetch(VITE_API_URL + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  })
  const text = await response.text()
  if (!response.ok) throw new Error(`${method} ${path}: ${response.status} ${text}`)
  return text ? JSON.parse(text) : null
}

const login = async (email, password) =>
  (await call('POST', '/auth/login', { body: { email, password } })).access_token

async function allTrails() {
  const items = []
  for (let page = 1; ; page++) {
    const result = await call('GET', `/trails?per_page=100&page=${page}`)
    items.push(...result.items)
    if (items.length >= result.total || result.items.length === 0) return items
  }
}

const author = await login(DEMO_AUTHOR_EMAIL, DEMO_AUTHOR_PASSWORD)
const demoNames = new Set(demoTrails.map((t) => t.body.name))
const existing = (await allTrails()).filter((t) => demoNames.has(t.name))

if (clear) {
  let removed = 0
  for (const { id, name } of existing) {
    // Same name is not enough: only rows this script wrote carry the mark.
    const detail = await call('GET', `/trails/${id}`)
    if (!detail.equipment.endsWith(DEMO_MARK)) {
      console.log(`kept (not demo data): ${name}`)
      continue
    }
    await call('DELETE', `/trails/${id}`, { token: author })
    removed++
  }
  console.log(`Removed ${removed} demo trails.`)
} else {
  const photos = JSON.parse(await readFile(new URL('../../src/content/demoTrailPhotos.json', import.meta.url), 'utf8'))
  const ranges = new Map((await call('GET', '/mountain-ranges')).map((r) => [r.name, r.id]))
  const hikers = []
  for (const pair of DEMO_HIKERS.split(',').filter(Boolean)) {
    const at = pair.indexOf(':')
    hikers.push(await login(pair.slice(0, at), pair.slice(at + 1)))
  }

  const ids = new Map(existing.map((t) => [t.name, t.id]))
  const have = new Set(ids.keys())
  const photoUrl = (key) => (key ? photos[key].url : null)
  const input = ({ range, photo, body }) => ({
    ...body,
    steps: demoSteps[body.name] ?? body.steps,
    mountain_range_id: ranges.get(range),
    image_url: photoUrl(photo),
  })
  let added = 0
  for (const [n, { range, photo, ratings, body }] of demoTrails.entries()) {
    if (have.has(body.name)) continue
    if (!ranges.has(range)) stop(`The database has no mountain range "${range}". Run "flask seed" first.`)
    const trail = await call('POST', '/trails', {
      token: author,
      body: input({ range, photo, body }),
    })
    ids.set(body.name, trail.id)
    added++
    for (const [i, token] of hikers.entries()) {
      const value = ratings[i]
      if (!value) continue
      await call('PUT', `/trails/${trail.id}/rating`, { token, body: { value } })
      if (value === 5) await call('PUT', `/trails/${trail.id}/favorite`, { token })
      if (value >= 4)
        await call('POST', `/trails/${trail.id}/transits`, {
          token,
          body: {
            date: `2026-${String(5 + (n % 5)).padStart(2, '0')}-${String(6 + i * 5).padStart(2, '0')}`,
            duration_minutes: Math.round(body.estimated_duration_min * (0.85 + i * 0.09)),
            distance_km: body.length_km,
            weather: ['sunny', 'cloudy', 'fog', 'sunny'][i % 4],
          },
        })
    }
  }

  // Details of the trail page. Each kind is written only where it is still missing.
  let detailed = 0
  for (const trail of demoTrails) {
    const { name } = trail.body
    const id = ids.get(name)
    const current = await call('GET', `/trails/${id}`)
    if (!current.equipment.endsWith(DEMO_MARK)) continue
    const steps = demoSteps[name]
    if (steps && JSON.stringify(steps) !== JSON.stringify(current.steps)) {
      await call('PUT', `/trails/${id}`, { token: author, body: input(trail) })
      detailed++
    }
    if (hikers.length === 0) continue
    if (demoComments[name] && (await call('GET', `/trails/${id}/comments`)).total === 0) {
      // Newest first on the page, so the first one here is written last.
      for (const { hiker, title, text, photo } of demoComments[name].toReversed())
        await call('POST', `/trails/${id}/comments`, {
          token: hikers[hiker % hikers.length],
          body: { title, text, image_url: photoUrl(photo) },
        })
      detailed++
    }
    const extra = demoPhotoTransits[name] ?? []
    if (extra.length > 0) {
      const logged = (await call('GET', `/trails/${id}/transits?per_page=100`)).items
      for (const [hiker, date, duration_minutes, distance_km, weather, photo] of extra) {
        if (logged.some((t) => t.date === date && t.duration_minutes === duration_minutes)) continue
        await call('POST', `/trails/${id}/transits`, {
          token: hikers[hiker % hikers.length],
          body: { date, duration_minutes, distance_km, weather, image_url: photoUrl(photo) },
        })
      }
      // After the crossings: following first would send the followers a notification for each.
      for (const token of hikers.slice(0, 2)) await call('PUT', `/trails/${id}/follow`, { token })
    }
  }
  console.log(`Details written for ${detailed} trails.`)
  console.log(`Added ${added} demo trails, ${have.size} already present, ${hikers.length} demo hikers.`)
}
