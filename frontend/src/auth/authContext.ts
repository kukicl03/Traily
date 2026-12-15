import { createContext } from 'react'
import type { LoginInput, User } from '../types/api'

/**
 * - `anonymous`: no usable token.
 * - `restoring`: a stored token exists and `GET /auth/me` is in flight (app start, tab switch).
 * - `authenticated`: the user is known.
 * - `error`: the token exists but `/auth/me` failed for a reason other than 401 (e.g. Engine down).
 */
export type AuthStatus = 'anonymous' | 'restoring' | 'authenticated' | 'error'

/** Why the last session ended; guards use it to pick the redirect (login with notice, or home). */
export type SessionEnd = 'expired' | 'logout' | null

export interface AuthContextValue {
  status: AuthStatus
  user: User | null
  error: unknown
  sessionEnd: SessionEnd
  /** Throws the ApiError from `/auth/login` (401 + remaining_attempts, 423 + retry_after_seconds…). */
  login: (input: LoginInput) => Promise<User>
  logout: () => Promise<void>
  loggingOut: boolean
  retry: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
