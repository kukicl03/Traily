// Runtime configuration, read once from Vite env vars (`frontend/.env`, keys listed in PROGRESS.md).
// Hosts are never hardcoded: the app must run across machines (AGENTS.md), so the Engine URL
// always comes from VITE_API_URL. It is validated at startup. A missing or invalid value does not
// blank the whole app (static pages still render); it is logged once and every API call then
// fails with the client-side code CONFIG_ERROR, shown as a Serbian message by ErrorState.
// (Validated by hand rather than with Zod to keep Zod out of the initial bundle.)

function parseApiUrl(raw: string | undefined): { url: string | null; error: string | null } {
  if (!raw) return { url: null, error: 'VITE_API_URL nije postavljen' }
  try {
    const parsed = new URL(raw)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { url: null, error: 'VITE_API_URL mora počinjati sa http:// ili https://' }
    }
    return { url: raw.replace(/\/+$/, ''), error: null }
  } catch {
    return { url: null, error: `VITE_API_URL nije ispravna adresa: "${raw}"` }
  }
}

const api = parseApiUrl(import.meta.env.VITE_API_URL)

/** Developer-facing reason the config is unusable, or null when it is valid. */
export const configError = api.error

if (configError) {
  console.warn(`[Traily] Neispravna konfiguracija (.env): ${configError}. API pozivi neće raditi.`)
}

export const env = {
  /** Engine REST base, e.g. `http://10.0.0.5:5000/api` (no trailing slash); null if not configured. */
  apiUrl: api.url,
  /** Engine origin for Socket.IO (API.md §8: `io(API_ORIGIN, ...)`), derived from the API URL. */
  apiOrigin: api.url ? new URL(api.url).origin : null,
  /** Shows TanStack Query devtools in development only. */
  queryDevtools: import.meta.env.DEV && import.meta.env.VITE_ENABLE_QUERY_DEVTOOLS === 'true',
  /** `npm run dev:simulation`: live events, notifications and administration come from src/dev. Never in a build (DEV is false). */
  simulateRealtime: import.meta.env.DEV && import.meta.env.MODE === 'simulation',
} as const
