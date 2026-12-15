import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import { loadAll } from '../../api/pages'
import { queryKeys } from '../../api/queryKeys'
import type { Transit, TransitInput } from '../../types/api'
import { transitsApi } from './api'

/** The whole journal, newest day first, so its totals are complete. */
export const journalQuery = queryOptions({
  queryKey: queryKeys.me.transits(),
  queryFn: ({ signal }) => loadAll((page) => transitsApi.mine(page, signal)),
})

/** The trail's list and record, the journal, and the author's highest summit (API.md §6). */
function refreshCrossings(queryClient: QueryClient, trailId: number) {
  void queryClient.invalidateQueries({ queryKey: queryKeys.trails.allTransits(trailId) })
  void queryClient.invalidateQueries({ queryKey: queryKeys.me.transits() })
  void queryClient.invalidateQueries({ queryKey: queryKeys.authors.all })
}

/** Adds a crossing, or replaces the one with `transit.id`. */
export function useSaveTransit(trailId: number, transit?: Transit) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: TransitInput) =>
      transit ? transitsApi.update(transit.id, input) : transitsApi.create(trailId, input),
    onSuccess: () => refreshCrossings(queryClient, trailId),
  })
}

export function useDeleteTransit(transit: Transit) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => transitsApi.remove(transit.id),
    // Also after an error: a 404 means the list on screen is out of date.
    onSettled: () => refreshCrossings(queryClient, transit.trail_id),
  })
}
