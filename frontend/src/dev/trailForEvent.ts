import type { QueryClient } from '@tanstack/react-query'
import { followedQuery } from '../api/savedTrails'
import { trailListQuery } from '../features/trails/queries'

/** A real trail for a simulated event: one the user follows, otherwise the newest one. */
export async function trailForEvent(queryClient: QueryClient): Promise<number> {
  const followed = await queryClient.ensureQueryData(followedQuery).catch(() => [])
  if (followed[0]) return followed[0].id
  return (await queryClient.ensureQueryData(trailListQuery({ per_page: 1 }))).items[0]?.id ?? 1
}
