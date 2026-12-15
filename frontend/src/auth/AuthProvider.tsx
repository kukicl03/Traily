// Session lifecycle (IMPLEMENTATION_PLAN.md §6). Lives inside the router (root route), so it can
// navigate; above every layout and page.
//
// - The token is the external store (`tokenStorage`); the user is the `['me']` query.
// - Start: a stored, unexpired token → GET /auth/me. 401 → silently anonymous; other failure →
//   status `error` with a retry (the token is kept: the Engine may just be down).
// - Login: clear the whole cache first (no data of a previous account can leak), seed `['me']`
//   from the response, then store the token.
// - Expiry: a timer at `exp` (re-checked when the tab becomes visible) and any 401 UNAUTHORIZED on
//   a request that carried the current token. Both end the session once (the token is compared,
//   so parallel 401s and late 401s from an old token are ignored) and go to
//   /prijava?next=…&sesija=istekla.
// - Logout: POST /auth/logout with the token (blocklist), then always clear locally and go home,
//   even if the request failed (the token then simply expires on its own).
// - Other tabs: a login, account switch or logout there clears this tab's cache too.
// No refresh token exists in the contract, so none is simulated: after 60 min the user logs in again.
import { useCallback, useEffect, useEffectEvent, useMemo, useState, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useLocation, useNavigate } from 'react-router'
import { setAccessTokenProvider } from '../api/client'
import { isTransient } from '../api/errors'
import { queryKeys } from '../api/queryKeys'
import { onSessionExpired } from '../api/sessionEvents'
import { paths } from '../app/paths'
import type { LoginInput, User } from '../types/api'
import { authApi } from './api'
import { AuthContext } from './authContext'
import type { AuthContextValue, AuthStatus, SessionEnd } from './authContext'
import { loginUrl } from './redirect'
import { msUntilExpiry, tokenStorage } from './tokenStorage'

setAccessTokenProvider(tokenStorage.get)

const MAX_TIMEOUT = 2 ** 31 - 1

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const location = useLocation()
  const token = useSyncExternalStore(tokenStorage.subscribe, tokenStorage.get, tokenStorage.get)
  const [sessionEnd, setSessionEnd] = useState<SessionEnd>(null)
  const [loggingOut, setLoggingOut] = useState(false)

  const me = useQuery({
    queryKey: queryKeys.me.all,
    queryFn: ({ signal }) => authApi.me(signal),
    enabled: !!token,
    staleTime: 5 * 60_000,
    retry: (failureCount, error) => failureCount < 1 && isTransient(error),
  })


  /** Ends the session for `expiredToken` if it is still the current one (idempotent). */
  const expire = useEffectEvent((expiredToken: string) => {
    if (loggingOut || tokenStorage.get() !== expiredToken) return
    const wasAuthenticated = queryClient.getQueryData(queryKeys.me.all) !== undefined
    tokenStorage.clear()
    queryClient.clear()
    if (wasAuthenticated) {
      setSessionEnd('expired')
      void navigate(loginUrl(`${location.pathname}${location.search}${location.hash}`, 'istekla'), { replace: true })
    }
    // Restoring with a revoked token: just become anonymous, no redirect, no notice.
  })

  useEffect(() => onSessionExpired((t) => expire(t)), [])

  useEffect(
    () =>
      tokenStorage.onExternalChange(() => {
        queryClient.clear()
        setSessionEnd(tokenStorage.get() ? null : 'logout')
      }),
    [queryClient],
  )

  useEffect(() => {
    if (!token) return
    const check = () => {
      if (msUntilExpiry(token) <= 0) expire(token)
    }
    const timer = window.setTimeout(check, Math.min(Math.max(msUntilExpiry(token), 0), MAX_TIMEOUT))
    const onVisible = () => document.visibilityState === 'visible' && check()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [token])

  const login = useCallback(
    async (input: LoginInput): Promise<User> => {
      const { access_token, user } = await authApi.login(input)
      queryClient.clear()
      queryClient.setQueryData(queryKeys.me.all, user)
      setSessionEnd(null)
      tokenStorage.set(access_token)
      return user
    },
    [queryClient],
  )

  const logout = useCallback(async () => {
    const current = tokenStorage.get()
    if (!current) return
    setLoggingOut(true)
    try {
      await authApi.logout(current)
    } catch {
      // Network error or already-invalid token: clear locally anyway.
    } finally {
      setSessionEnd('logout')
      tokenStorage.clear()
      queryClient.clear()
      setLoggingOut(false)
      void navigate(paths.home, { replace: true })
    }
  }, [navigate, queryClient])

  const status: AuthStatus = !token ? 'anonymous' : me.data ? 'authenticated' : me.isError ? 'error' : 'restoring'
  const { refetch } = me

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user: token ? (me.data ?? null) : null,
      error: me.error,
      sessionEnd,
      login,
      logout,
      loggingOut,
      retry: () => void refetch(),
    }),
    [status, token, me.data, me.error, sessionEnd, login, logout, loggingOut, refetch],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}
