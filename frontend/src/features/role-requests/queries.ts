// Asking for the author role (docs/API.md §4). The role itself is changed only by an administrator
// on the Engine; nothing here writes it.
import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../api/client'
import { isApiError } from '../../api/errors'
import { queryKeys } from '../../api/queryKeys'
import { sessionGuard } from '../../auth/sessionGuard'
import type { RoleRequest } from '../../types/api'

/** Own requests, newest first. */
export const roleRequestsQuery = queryOptions({
  queryKey: queryKeys.me.roleRequests(),
  queryFn: ({ signal }) => api.get<RoleRequest[]>('/role-requests/me', undefined, signal),
})

export function useRequestAuthorRole() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => api.post<RoleRequest>('/role-requests'),
    onMutate: () => ({ sameSession: sessionGuard() }),
    onSuccess: (request, _input, { sameSession }) => {
      if (!sameSession()) return
      queryClient.setQueryData<RoleRequest[]>(queryKeys.me.roleRequests(), (list = []) => [request, ...list])
    },
    // 409: sent already (another tab). 403: the role has changed. The page then shows the real state.
    onError: (error) => {
      if (!isApiError(error) || (error.code !== 'CONFLICT' && error.code !== 'FORBIDDEN')) return
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.roleRequests() })
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.all, exact: true })
    },
  })
}
