// What an administrator changes (docs/API.md §5). Roles and accounts change only on the Engine: the
// lists are read again afterwards, and nothing here writes a role.
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { isApiError } from '../../api/errors'
import { queryKeys } from '../../api/queryKeys'
import { sessionGuard } from '../../auth/sessionGuard'
import type { RoleRequest, User } from '../../types/api'
import { receiveRoleRequest } from '../notifications/cache'
import { adminApi } from './api'
import { removePending } from './cache'
import type { CurrentReport } from './queries'

/** Somebody else was faster: the item has been decided or deleted already. */
export const isOutdated = (error: unknown) => isApiError(error) && (error.code === 'NOT_FOUND' || error.code === 'CONFLICT')

function useRefresh() {
  const queryClient = useQueryClient()
  return (...keys: (readonly unknown[])[]) => {
    for (const queryKey of keys) void queryClient.invalidateQueries({ queryKey })
  }
}

export function useDeleteUser() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: async (user: User) => (await adminApi()).deleteUser(user.id),
    onMutate: () => ({ sameSession: sessionGuard() }),
    onSuccess: (_data, _user, { sameSession }) => {
      // The account takes its trails, crossings, ratings and comments along (MODEL.md, CASCADE).
      if (sameSession())
        refresh(
          queryKeys.admin.allUsers(),
          queryKeys.admin.stats(),
          queryKeys.admin.allRoleRequests(),
          queryKeys.trails.all,
          queryKeys.authors.all,
          queryKeys.me.favorites(),
          queryKeys.me.followed(),
          queryKeys.me.transits(),
        )
    },
    onError: (error, _user, context) => {
      if (isOutdated(error) && context?.sameSession()) refresh(queryKeys.admin.allUsers(), queryKeys.admin.stats())
    },
  })
}

export type Decision = { request: RoleRequest; approve: true } | { request: RoleRequest; approve: false; reason: string }

export function useDecide(adminId: number) {
  const queryClient = useQueryClient()
  const refresh = useRefresh()
  return useMutation({
    mutationFn: async (decision: Decision) => {
      const admin = await adminApi()
      return decision.approve ? admin.approve(decision.request.id) : admin.reject(decision.request.id, decision.reason)
    },
    onMutate: () => ({ sameSession: sessionGuard() }),
    onSuccess: (decided, _decision, { sameSession }) => {
      if (!sameSession()) return
      removePending(queryClient, decided.id)
      receiveRoleRequest(queryClient, adminId, decided)
      refresh(queryKeys.admin.allRoleRequests(), queryKeys.admin.allUsers(), queryKeys.admin.stats())
    },
    onError: (error, _decision, context) => {
      if (isOutdated(error) && context?.sameSession()) refresh(queryKeys.admin.allRoleRequests())
    },
  })
}

export function useCreateReport() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => (await adminApi()).createReport(),
    onMutate: () => ({ sameSession: sessionGuard() }),
    onSuccess: ({ report_id }, _input, { sameSession }) => {
      if (!sameSession()) return
      const report: CurrentReport = { id: report_id, requestedAt: new Date().toISOString() }
      queryClient.setQueryData(queryKeys.admin.currentReport(), report)
    },
  })
}

export class NotPdfError extends Error {}

/** Fetches the finished report, checks that it is a PDF and hands it to the browser as a file. */
export function useDownloadReport() {
  return useMutation({
    mutationFn: async (report: CurrentReport) => {
      const sameSession = sessionGuard()
      const file = await (await adminApi()).downloadReport(report.id)
      if ((await file.slice(0, 5).text()) !== '%PDF-') throw new NotPdfError('The response is not a PDF')
      if (!sameSession()) return
      const url = URL.createObjectURL(new Blob([file], { type: 'application/pdf' }))
      const link = document.createElement('a')
      link.href = url
      link.download = `traily-izvestaj-${report.requestedAt.slice(0, 10)}.pdf`
      document.body.append(link)
      link.click()
      link.remove()
      // The browser has taken the file over by then.
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
    },
  })
}
