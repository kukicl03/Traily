// Writing trails (author only, API.md §6), ratings, comments, and the two lists of every user.
import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import { queryKeys } from '../../api/queryKeys'
import { sessionGuard } from '../../auth/sessionGuard'
import type { CommentInput, TrailDetail, TrailInput, TrailListItem } from '../../types/api'
import { trailsApi } from './api'

/**
 * Favourites and following (API.md §6, §7): two separate lists, one kind of switch.
 * `list` is the user's own complete list, `affects` everything else that shows the change.
 */
const toggles = {
  favorite: {
    send: trailsApi.setFavorite,
    list: queryKeys.me.favorites(),
    isOn: (t: TrailDetail) => t.is_favorite,
    patch: (t: TrailDetail, on: boolean): TrailDetail => ({
      ...t,
      is_favorite: on,
      favorites_count: t.favorites_count + (on ? 1 : -1),
    }),
    // Cards show the number of favourites, and the Engine orders lists by it.
    affects: [queryKeys.trails.lists(), queryKeys.trails.populars(), queryKeys.me.followed(), queryKeys.authors.all],
  },
  follow: {
    send: trailsApi.setFollowing,
    list: queryKeys.me.followed(),
    isOn: (t: TrailDetail) => t.is_following,
    patch: (t: TrailDetail, on: boolean): TrailDetail => ({
      ...t,
      is_following: on,
      followers_count: t.followers_count + (on ? 1 : -1),
    }),
    affects: [],
  },
}

export type TrailToggle = keyof typeof toggles

/**
 * Switches one trail on or off. The trail's page and the user's list change at once and change back
 * if the Engine refuses. The answer is 204, so both are then read again for the exact counts.
 */
export function useTrailToggle(kind: TrailToggle) {
  const queryClient = useQueryClient()
  const { send, list, isOn, patch, affects } = toggles[kind]
  const mutationKey = ['trail-toggle', kind]

  const setDetail = (id: number, on: boolean) =>
    queryClient.setQueryData<TrailDetail>(queryKeys.trails.detail(id), (t) => (t && isOn(t) !== on ? patch(t, on) : t))
  const setList = (change: (trails: TrailListItem[]) => TrailListItem[]) =>
    queryClient.setQueryData<TrailListItem[]>(list, (trails) => trails && change(trails))

  return useMutation({
    mutationKey,
    mutationFn: ({ trail, on }: { trail: TrailListItem; on: boolean }) => send(trail.id, on),
    onMutate: async ({ trail, on }) => {
      const sameSession = sessionGuard()
      await Promise.all([
        queryClient.cancelQueries({ queryKey: queryKeys.trails.detail(trail.id) }),
        queryClient.cancelQueries({ queryKey: list }),
      ])
      const position = queryClient.getQueryData<TrailListItem[]>(list)?.findIndex((t) => t.id === trail.id) ?? -1
      if (sameSession()) {
        setDetail(trail.id, on)
        setList((trails) => {
          const others = trails.filter((t) => t.id !== trail.id)
          return on ? [trail, ...others] : others
        })
      }
      return { sameSession, position }
    },
    // Undo only this trail: others may have changed in the meantime.
    onError: (_error, { trail, on }, undo) => {
      if (!undo?.sameSession()) return
      setDetail(trail.id, !on)
      setList((trails) => {
        const others = trails.filter((t) => t.id !== trail.id)
        return undo.position < 0 ? others : others.toSpliced(undo.position, 0, trail)
      })
    },
    onSettled: (_data, _error, { trail }) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.trails.detail(trail.id) })
      // Several rows can be switched in a row: reading the list while another request is still on
      // its way would bring that row back for a moment.
      if (queryClient.isMutating({ mutationKey }) > 1) return
      for (const queryKey of [list, ...affects]) void queryClient.invalidateQueries({ queryKey })
    },
  })
}

/** 1 to 5, or null to take the rating back. The answer carries the trail's new average. */
export function useRateTrail(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (value: number | null) => trailsApi.rate(id, value),
    onMutate: () => ({ sameSession: sessionGuard() }),
    onSuccess: (result, _value, { sameSession }) => {
      if (!sameSession()) return
      queryClient.setQueryData<TrailDetail>(queryKeys.trails.detail(id), (t) => t && { ...t, ...result })
      refreshListings(queryClient)
    },
  })
}

export function useAddComment(trailId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CommentInput) => trailsApi.addComment(trailId, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.trails.allComments(trailId) }),
  })
}

export function useDeleteComment(trailId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (commentId: number) => trailsApi.removeComment(commentId),
    // Also after an error: a 404 means the list on screen is out of date.
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.trails.allComments(trailId) }),
  })
}

/**
 * Everything that shows trails from the outside: registers (also "Moje staze", a register with
 * `author_id`), the popular list, authors' figures and the user's own lists.
 */
const listings = [
  queryKeys.trails.lists(),
  queryKeys.trails.populars(),
  queryKeys.authors.all,
  queryKeys.me.favorites(),
  queryKeys.me.followed(),
  queryKeys.me.transits(),
]

function refreshListings(queryClient: QueryClient) {
  for (const queryKey of listings) void queryClient.invalidateQueries({ queryKey })
}

/** Creates a trail, or replaces the one with `trail.id` (PUT takes the whole TrailInput). */
export function useSaveTrail(trail?: TrailDetail) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: TrailInput) => (trail ? trailsApi.update(trail.id, input) : trailsApi.create(input)),
    onMutate: () => ({ sameSession: sessionGuard() }),
    onSuccess: (saved, _input, { sameSession }) => {
      // The answer holds what this author may do and has rated; it is not for the next visitor.
      if (!sameSession()) return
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
