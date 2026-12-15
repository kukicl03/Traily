// Writing trails (author only, API.md §6), and the two lists of every user.
//
// Favourites and following (API.md §6, §7): two separate lists, one kind of switch. Both update the
// trail page at once and take the change back if the Engine refuses it. The answer is 204, so
// the page then re-reads the trail for the exact counts.
import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import { queryKeys } from '../../api/queryKeys'
import type { TrailDetail, TrailInput } from '../../types/api'
import { trailsApi } from './api'

const toggles = {
  favorite: {
    send: trailsApi.setFavorite,
    patch: (t: TrailDetail, on: boolean): TrailDetail => ({
      ...t,
      is_favorite: on,
      favorites_count: t.favorites_count + (on ? 1 : -1),
    }),
    // Cards show the number of favourites, and the Engine orders lists by it.
    affects: [['me', 'favorites'], queryKeys.trails.lists(), ['trails', 'popular']],
  },
  follow: {
    send: trailsApi.setFollowing,
    patch: (t: TrailDetail, on: boolean): TrailDetail => ({
      ...t,
      is_following: on,
      followers_count: t.followers_count + (on ? 1 : -1),
    }),
    affects: [['me', 'followed']],
  },
}

export type TrailToggle = keyof typeof toggles

export function useTrailToggle(id: number, kind: TrailToggle) {
  const queryClient = useQueryClient()
  const { send, patch, affects } = toggles[kind]
  const detailKey = queryKeys.trails.detail(id)

  return useMutation({
    mutationFn: (on: boolean) => send(id, on),
    onMutate: async (on) => {
      await queryClient.cancelQueries({ queryKey: detailKey })
      queryClient.setQueryData<TrailDetail>(detailKey, (t) => t && patch(t, on))
    },
    // Undo only this switch: the other one may have changed in the meantime.
    onError: (_error, on) => queryClient.setQueryData<TrailDetail>(detailKey, (t) => t && patch(t, !on)),
    onSettled: () => {
      for (const queryKey of affects) void queryClient.invalidateQueries({ queryKey })
      return queryClient.invalidateQueries({ queryKey: detailKey })
    },
  })
}

/**
 * Everything that shows trails from the outside: registers (also "Moje staze", a register with
 * `author_id`), the popular list, authors' figures and the user's own lists.
 */
const listings = [
  queryKeys.trails.lists(),
  ['trails', 'popular'],
  queryKeys.authors.all,
  ['me', 'favorites'],
  ['me', 'followed'],
  ['me', 'transits'],
]

function refreshListings(queryClient: QueryClient) {
  for (const queryKey of listings) void queryClient.invalidateQueries({ queryKey })
}

/** Creates a trail, or replaces the one with `trail.id` (PUT takes the whole TrailInput). */
export function useSaveTrail(trail?: TrailDetail) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: TrailInput) => (trail ? trailsApi.update(trail.id, input) : trailsApi.create(input)),
    onSuccess: (saved) => {
      queryClient.setQueryData(queryKeys.trails.detail(saved.id), saved)
      // The forecast belongs to the old summit; the Engine drops its copy too.
      if (trail && (trail.peak_latitude !== saved.peak_latitude || trail.peak_longitude !== saved.peak_longitude))
        queryClient.removeQueries({ queryKey: queryKeys.trails.weather(saved.id) })
      refreshListings(queryClient)
    },
  })
}

export function useDeleteTrail(id: number) {
  const queryClient = useQueryClient()
  const mutation = useMutation({
    mutationFn: () => trailsApi.remove(id),
    // Also after an error: a 404 means the trail is gone and the lists are out of date.
    onSettled: () => refreshListings(queryClient),
  })
  /** Call after leaving the trail's page: removing data it still shows would ask for it again. */
  const forget = () => {
    queryClient.removeQueries({ queryKey: queryKeys.trails.detail(id) })
    queryClient.removeQueries({ queryKey: ['trails', id] })
  }
  return { ...mutation, forget }
}
