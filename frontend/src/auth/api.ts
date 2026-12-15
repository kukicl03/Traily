// Auth endpoints (docs/API.md §3). Only documented and implemented routes.
import { api, apiFetch } from '../api/client'
import type { LoginInput, LoginResponse, RegisterInput, User } from '../types/api'

export const authApi = {
  login: (input: LoginInput) => api.post<LoginResponse>('/auth/login', input),
  register: (input: RegisterInput) => api.post<User>('/auth/register', input),
  me: (signal?: AbortSignal) => api.get<User>('/auth/me', undefined, signal),
  /** Blocklists the token in Redis until it expires (204). */
  logout: (token: string) => apiFetch<void>('/auth/logout', { method: 'POST', token }),
}
