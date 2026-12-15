import { keepPreviousData, queryOptions, skipToken } from '@tanstack/react-query'
import { queryKeys } from '../../api/queryKeys'
import type { AdminUserParams, RoleRequestStatus } from '../../types/api'
import { adminApi } from './api'

export const ADMIN_PER_PAGE = 20

export const statsQuery = queryOptions({
  queryKey: queryKeys.admin.stats(),
  queryFn: async ({ signal }) => (await adminApi()).stats(signal),
})

export const usersQuery = (params: AdminUserParams) =>
  queryOptions({
    queryKey: queryKeys.admin.users(params),
    queryFn: async ({ signal }) => (await adminApi()).users({ ...params, per_page: ADMIN_PER_PAGE }, signal),
    placeholderData: keepPreviousData,
  })

/** `total` of the first pending page is the number beside "Zahtevi" in the menu. */
export const adminRoleRequestsQuery = (status: RoleRequestStatus, page = 1) =>
  queryOptions({
    queryKey: queryKeys.admin.roleRequests(status, page),
    queryFn: async ({ signal }) => (await adminApi()).roleRequests({ status, page, per_page: ADMIN_PER_PAGE }, signal),
  })

/** The report asked for in this session. The contract has no list of reports, so only this one is known. */
export interface CurrentReport {
  id: string | number
  /** When this browser asked for it; the Engine gives no time. */
  requestedAt: string
}

/** In the query cache, so it survives a visit to another page and goes away with the session. */
export const currentReportQuery = queryOptions<CurrentReport | null>({
  queryKey: queryKeys.admin.currentReport(),
  queryFn: skipToken,
  initialData: null,
  staleTime: Infinity,
  gcTime: Infinity,
})

const POLL = 1_500
const SLOW_POLL = 10_000
/** After this long a report counts as slow: the page says so and asks less often. */
export const SLOW_AFTER = 120_000

export const isSlow = (report: CurrentReport) => Date.now() - Date.parse(report.requestedAt) > SLOW_AFTER

/** API.md §5: asked every 1–2 s until the report is done or has failed. Stops on an error. */
export const reportStatusQuery = (report: CurrentReport) =>
  queryOptions({
    queryKey: queryKeys.admin.report(report.id),
    queryFn: async ({ signal }) => (await adminApi()).reportStatus(report.id, signal),
    staleTime: 0,
    refetchInterval: ({ state }) =>
      state.status === 'error' || (state.data && state.data.status !== 'pending') ? false : isSlow(report) ? SLOW_POLL : POLL,
  })
