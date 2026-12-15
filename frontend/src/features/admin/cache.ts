import type { QueryClient } from '@tanstack/react-query'
import { queryKeys } from '../../api/queryKeys'
import type { Paginated, RoleRequest } from '../../types/api'

/** A decided request leaves the pending lists at once, so nobody can decide it again. */
export function removePending(queryClient: QueryClient, id: number) {
  queryClient.setQueriesData<Paginated<RoleRequest>>({ queryKey: queryKeys.admin.pendingRequests() }, (page) =>
    page?.items.some((r) => r.id === id) ? { ...page, items: page.items.filter((r) => r.id !== id), total: page.total - 1 } : page,
  )
}
