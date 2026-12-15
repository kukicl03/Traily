// Administration over REST (docs/API.md §5). Routes the Engine does not have yet answer 501 (INTEGRATION_STATUS.md).
import { api, apiFetch } from '../../api/client'
import { env } from '../../config/env'
import type { AdminStats, AdminUserParams, PageParams, Paginated, ReportStatus, RoleRequest, RoleRequestStatus, User } from '../../types/api'

export interface RoleRequestParams extends PageParams {
  status: RoleRequestStatus
}

const engine = {
  stats: (signal?: AbortSignal) => api.get<AdminStats>('/admin/stats', undefined, signal),
  users: (params: AdminUserParams, signal?: AbortSignal) => api.get<Paginated<User>>('/admin/users', { ...params }, signal),
  deleteUser: (id: number) => api.delete(`/admin/users/${id}`),
  roleRequests: (params: RoleRequestParams, signal?: AbortSignal) =>
    api.get<Paginated<RoleRequest>>('/admin/role-requests', { ...params }, signal),
  approve: (id: number) => api.post<RoleRequest>(`/admin/role-requests/${id}/approve`),
  reject: (id: number, reason: string) => api.post<RoleRequest>(`/admin/role-requests/${id}/reject`, { reason }),
  createReport: () => api.post<{ report_id: string | number }>('/admin/reports'),
  reportStatus: (id: string | number, signal?: AbortSignal) =>
    api.get<{ status: ReportStatus }>(`/admin/reports/${encodeURIComponent(id)}`, undefined, signal),
  /** The token travels in the header, as everywhere; never in the address. */
  downloadReport: (id: string | number) =>
    apiFetch<Blob>(`/admin/reports/${encodeURIComponent(id)}/download`, { responseType: 'blob' }),
}

export type AdminApi = typeof engine

/** The Engine, or its stand-in under `npm run dev:simulation` (removed from builds). */
export async function adminApi(): Promise<AdminApi> {
  if (import.meta.env.DEV && env.simulateRealtime) return (await import('../../dev/simulatedAdmin')).simulatedAdminApi
  return engine
}
