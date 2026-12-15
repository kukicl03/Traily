// Route guards (authentication ≠ authorization):
// - RequireAuth: must be logged in, else → /prijava?next=<here> (or home right after a logout).
// - RequireRole: logged in AND has the role, else a "Nemate pristup" page (no redirect, so no loop).
// - GuestOnly: login/registration; a logged-in user goes to the safe `next` target.
// While the session is restoring, guards render a placeholder instead of redirecting.
// Guards are UX: the Engine checks the token and role on every request.
import { Navigate, Outlet, useLocation, useSearchParams } from 'react-router'
import { paths } from '../app/paths'
import { ErrorState } from '../components/feedback/ErrorState'
import { PageMessage } from '../components/feedback/PageMessage'
import { LoadingRegion, Skeleton, SkeletonText } from '../components/feedback/Skeleton'
import { ButtonLinkTo } from '../components/ui/Button'
import { roleLabel } from '../i18n/labels'
import type { Role } from '../types/api'
import { can, hasRole } from './permissions'
import { loginUrl, safeNext } from './redirect'
import { useAuth } from './useAuth'

function SessionPending() {
  return (
    <LoadingRegion label="Proveravamo prijavu…" className="wrap py-20 md:py-28">
      <Skeleton className="h-12 w-2/3 max-w-xl" />
      <SkeletonText lines={2} className="mt-5 max-w-xl" />
    </LoadingRegion>
  )
}

function SessionError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="wrap py-20 md:py-28">
      <ErrorState error={error} onRetry={retry} title="Prijava nije proverena" />
    </div>
  )
}

/** Renders children (or the nested routes) only for a logged-in user. */
function useAuthGate() {
  const auth = useAuth()
  const location = useLocation()
  if (auth.status === 'restoring') return { blocked: <SessionPending /> }
  if (auth.status === 'error') return { blocked: <SessionError error={auth.error} retry={auth.retry} /> }
  if (auth.status === 'anonymous') {
    const to =
      auth.sessionEnd === 'logout'
        ? paths.home
        : loginUrl(`${location.pathname}${location.search}${location.hash}`, auth.sessionEnd === 'expired' ? 'istekla' : undefined)
    return { blocked: <Navigate to={to} replace /> }
  }
  return { blocked: null, user: auth.user }
}

export function RequireAuth() {
  const { blocked } = useAuthGate()
  return blocked ?? <Outlet />
}

export function RequireRole({ roles }: { roles: readonly Role[] }) {
  const { blocked, user } = useAuthGate()
  if (blocked) return blocked
  if (!hasRole(user, roles)) {
    const forAuthors = roles.includes('author')
    const canApply = forAuthors && can.requestAuthorRole(user!)
    return (
      <PageMessage
        title="Nemate pristup ovoj stranici"
        action={
          <ButtonLinkTo to={canApply ? paths.becomeAuthor : paths.home} variant="primary">
            {canApply ? 'Postani autor' : 'Nazad na početnu'}
          </ButtonLinkTo>
        }
      >
        Ova stranica je za {forAuthors ? 'autore staza' : 'administratore'}. Prijavljeni ste kao{' '}
        {roleLabel[user!.role].toLowerCase()}.{canApply && ' Ulogu autora možete da zatražite.'}
      </PageMessage>
    )
  }
  return <Outlet />
}

export function GuestOnly() {
  const auth = useAuth()
  const [params] = useSearchParams()
  if (auth.status === 'restoring') return <SessionPending />
  if (auth.status === 'authenticated') return <Navigate to={safeNext(params.get('next'))} replace />
  return <Outlet />
}
