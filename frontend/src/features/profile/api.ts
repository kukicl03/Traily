// The user's own profile (docs/API.md §4). Saving answers with the whole User, which is the
// session's `['me']` query, so the header shows the new name and photograph at once.
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../api/client'
import { queryKeys } from '../../api/queryKeys'
import { sessionGuard } from '../../auth/sessionGuard'
import type { ProfileInput, User } from '../../types/api'

export function useSaveProfile() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ProfileInput) => api.put<User>('/users/me', input),
    onMutate: () => ({ sameSession: sessionGuard() }),
    onSuccess: (user, _input, { sameSession }) => {
      if (!sameSession()) return
      queryClient.setQueryData(queryKeys.me.all, user)
      // The name and photograph stand beside trails, comments and crossings.
      void queryClient.invalidateQueries({ queryKey: queryKeys.trails.all })
      void queryClient.invalidateQueries({ queryKey: queryKeys.authors.all })
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.transits() })
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.favorites() })
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.followed() })
    },
  })
}
