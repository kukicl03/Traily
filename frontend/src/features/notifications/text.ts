// Serbian text of a notification, built from its `type` and `data`. The Engine's own `title` and
// `message` are never shown (they mix languages). The contract has no trail name in `data`, so the
// name comes from the trail (`useTrailName`, `trailName`).
import { useQuery } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import { isApiError } from '../../api/errors'
import { queryKeys } from '../../api/queryKeys'
import { notificationTypeLabel, stormKindLabel } from '../../i18n/labels'
import { formatInt, plural } from '../../lib/format'
import type { Notification, TrailDetail, TrailListItem } from '../../types/api'
import { trailDetailQuery } from '../trails/queries'

export const typeLabel = (n: Notification) => notificationTypeLabel[n.type]

/** What happened, in one line, without the trail's name. */
export function notificationLine(n: Notification): string {
  switch (n.type) {
    case 'new_transit':
      return `${n.data.user.first_name} ${n.data.user.last_name} ima novi prelazak ove staze.`
    case 'storm_warning': {
      // `wind_kmh` is the only figure API.md documents; other kinds carry none.
      const wind = n.data.storm_kind === 'strong_wind' ? n.data.wind_kmh : undefined
      const figure = typeof wind === 'number' ? `, do ${formatInt(wind)} km/h` : ''
      return `${stormKindLabel[n.data.storm_kind]} na vrhu${figure}. Očekuje se u roku od 24 sata od slanja.`
    }
    case 'role_decision':
      return n.data.status === 'approved' ? 'Vaš zahtev je odobren. Sada možete da objavljujete staze.' : 'Vaš zahtev je odbijen.'
  }
}

const inCache = (queryClient: QueryClient, id: number) =>
  queryClient.getQueryData<TrailDetail>(queryKeys.trails.detail(id))?.name ??
  queryClient.getQueryData<TrailListItem[]>(queryKeys.me.followed())?.find((t) => t.id === id)?.name

/** For a toast: from the cache, otherwise from the Engine, but a toast waits three seconds at most. */
export async function trailName(queryClient: QueryClient, id: number | null): Promise<string | null> {
  if (id === null) return null
  const known = inCache(queryClient, id)
  if (known) return known
  const asked = queryClient.fetchQuery(trailDetailQuery(id)).then(
    (trail) => trail.name,
    () => null,
  )
  return Promise.race([asked, new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 3_000))])
}

/** `gone`: the trail has been deleted since. */
export function useTrailName(id: number | null): { name: string | null; gone: boolean } {
  const { data, error } = useQuery({ ...trailDetailQuery(id ?? 0), enabled: id !== null, staleTime: 5 * 60_000 })
  return { name: data?.name ?? null, gone: id === null || (isApiError(error) && error.code === 'NOT_FOUND') }
}

/** "3 nepročitana", or "3 nova" while the Engine keeps no read state. */
export function countLabel(count: number, stored: boolean): string {
  return stored
    ? `${formatInt(count)} ${plural(count, 'nepročitano', 'nepročitana', 'nepročitanih')}`
    : `${formatInt(count)} ${plural(count, 'novo', 'nova', 'novih')}`
}
