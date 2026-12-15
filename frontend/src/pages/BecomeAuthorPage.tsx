// `/postani-autor` (RequireAuth; SPEC §3.2). The request has no fields; an administrator decides.
// The page always shows what the Engine says about the last request, never a state of its own.
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { CircleCheck, CircleX, Hourglass } from 'lucide-react'
import { isApiError, isNotImplemented } from '../api/errors'
import { queryKeys } from '../api/queryKeys'
import { paths } from '../app/paths'
import { can } from '../auth/permissions'
import { useAuth } from '../auth/useAuth'
import { NotAvailable } from '../components/feedback/NotAvailable'
import { QueryState } from '../components/feedback/QueryState'
import { LoadingRegion, Skeleton } from '../components/feedback/Skeleton'
import { SuccessStatus } from '../components/feedback/SuccessStatus'
import { Button, ButtonLinkTo } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/Dialog'
import { roleRequestsQuery, useRequestAuthorRole } from '../features/role-requests/queries'
import { errorMessage } from '../i18n/errors'
import { roleRequestStatusLabel } from '../i18n/labels'
import { formatDate } from '../lib/format'

const rights = [
  ['Objavljujete staze', 'Upisujete dužinu, uspon, deonice i opremu za staze koje dobro poznajete.'],
  ['Uređujete svoje staze', 'Svoje staze menjate i brišete kad god zatreba. Tuđe ne.'],
  ['Dobijate javni profil', 'Na njemu su vaše staze, njihova prosečna ocena i najviši vrh koji ste osvojili.'],
]

const statusIcon = {
  pending: <Hourglass aria-hidden className="size-5 text-forest" />,
  approved: <CircleCheck aria-hidden className="size-5 text-success" />,
  rejected: <CircleX aria-hidden className="size-5 text-danger" />,
}

interface StatusProps {
  icon?: ReactNode
  title: string
  children: ReactNode
  action?: ReactNode
}

function Status({ icon, title, children, action }: StatusProps) {
  return (
    <div>
      <h2 className="display flex items-start gap-3 text-h3 text-forest">
        {icon && <span className="mt-1.5 shrink-0">{icon}</span>}
        {title}
      </h2>
      <div className="mt-3 text-ink-muted">{children}</div>
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

function RequestPanel() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const query = useQuery(roleRequestsQuery)
  const request = useRequestAuthorRole()
  const [asking, setAsking] = useState(false)
  const [sent, setSent] = useState(false)
  const last = query.data?.[0]
  const mayAsk = can.requestAuthorRole(user)

  // Approved, but the session still holds the old role: read the user again.
  const outdated = last?.status === 'approved' && mayAsk
  useEffect(() => {
    if (outdated) void queryClient.invalidateQueries({ queryKey: queryKeys.me.all, exact: true })
  }, [outdated, queryClient])

  if (!mayAsk)
    return (
      <Status
        icon={statusIcon.approved}
        title="Već možete da objavljujete staze"
        action={
          <ButtonLinkTo to={paths.trailNew} variant="primary">
            Objavi stazu
          </ButtonLinkTo>
        }
      >
        {last?.status === 'approved' && last.decided_at ? (
          <p>Vaš zahtev je odobren {formatDate(last.decided_at)}</p>
        ) : (
          <p>Uloga vašeg naloga to već dozvoljava, pa zahtev nije potreban.</p>
        )}
      </Status>
    )

  if (isNotImplemented(request.error)) return <NotAvailable feature="Zahtev za ulogu autora" />

  const close = () => {
    if (request.isPending) return
    request.reset()
    setAsking(false)
  }
  const confirm = () => {
    if (request.isPending) return
    request.mutate(undefined, {
      onSuccess: () => {
        setAsking(false)
        setSent(true)
      },
      // Sent already, e.g. from another tab: the page shows that request instead of an error.
      onError: (error) => isApiError(error) && error.code === 'CONFLICT' && setAsking(false),
    })
  }
  const ask = (label: string) => (
    <Button variant="primary" onClick={() => setAsking(true)}>
      {label}
    </Button>
  )

  return (
    <>
      <SuccessStatus className="mb-6">{sent && last?.status === 'pending' ? 'Zahtev je poslat.' : null}</SuccessStatus>
      <QueryState
        query={query}
        feature="Zahtev za ulogu autora"
        errorTitle="Stanje zahteva nije učitano"
        loading={
          <LoadingRegion label="Proveravamo vaš zahtev…" className="flex flex-col gap-4">
            <Skeleton on="stone" className="h-8 w-3/4" />
            <Skeleton on="stone" className="h-16" />
            <Skeleton on="stone" className="h-11 w-44" />
          </LoadingRegion>
        }
      >
        {() => {
          if (!last)
            return (
              <Status title="Pošaljite zahtev" action={ask('Postani autor')}>
                <p>Administrator pregleda svaki zahtev. Ništa ne treba da popunjavate, a odluku ćete videti na ovoj strani.</p>
              </Status>
            )
          if (last.status === 'pending')
            return (
              <Status icon={statusIcon.pending} title="Zahtev čeka odluku">
                <p>
                  Poslali ste ga {formatDate(last.created_at)} Dok ga administrator ne pregleda, novi zahtev ne možete da
                  pošaljete. Odluka će se pojaviti ovde.
                </p>
              </Status>
            )
          if (last.status === 'rejected')
            return (
              <Status icon={statusIcon.rejected} title="Zahtev je odbijen" action={ask('Pošalji novi zahtev')}>
                {last.decided_at && <p>Odluka je doneta {formatDate(last.decided_at)}</p>}
                {last.rejection_reason && (
                  <div className="mt-4 border-t border-forest/20 pt-4">
                    <p className="text-caption font-bold text-ink">Obrazloženje administratora</p>
                    <p className="mt-1 wrap-break-word whitespace-pre-line text-ink">{last.rejection_reason}</p>
                  </div>
                )}
              </Status>
            )
          return (
            <Status icon={statusIcon.approved} title="Zahtev je odobren">
              <p>Osvežavamo vaš nalog. Ako se za nekoliko trenutaka ništa ne promeni, učitajte stranu ponovo.</p>
            </Status>
          )
        }}
      </QueryState>

      {query.data && query.data.length > 1 && (
        <div className="mt-8 border-t border-forest/20 pt-5">
          <h3 className="text-caption font-bold text-ink">Raniji zahtevi</h3>
          <ul className="mt-2 flex flex-col gap-2 text-small text-ink-muted">
            {query.data.slice(1).map((r) => (
              <li key={r.id} className="wrap-break-word">
                {formatDate(r.created_at)} {roleRequestStatusLabel[r.status]}
                {r.rejection_reason && `: ${r.rejection_reason}`}
              </li>
            ))}
          </ul>
        </div>
      )}

      <ConfirmDialog
        open={asking}
        onClose={close}
        onConfirm={confirm}
        title="Slanje zahteva"
        description="Administrator će dobiti vaš zahtev za ulogu autora, sa vašim imenom i email adresom."
        confirmLabel={request.isPending ? 'Šaljemo…' : 'Pošalji zahtev'}
        pending={request.isPending}
        error={request.error ? `Zahtev nije poslat. ${errorMessage(request.error)}` : undefined}
      />
    </>
  )
}

export default function BecomeAuthorPage() {
  return (
    <div className="wrap pt-8 pb-16 md:pt-14 md:pb-24">
      <title>Postani autor – Traily</title>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-12 lg:grid-cols-[minmax(0,1fr)_420px] lg:grid-rows-[auto_1fr] lg:gap-x-20 lg:gap-y-10">
        <div>
          <h1 className="display text-h2-sm leading-[0.98] text-forest md:text-[64px]">Postani autor</h1>
          <p className="mt-4 max-w-[56ch] text-lead text-ink-muted">
            Staze na Traily-ju upisuju planinari koji su ih prešli. Ako neku dobro poznajete, podelite je sa drugima.
          </p>
        </div>
        {/* Second on a phone: whoever comes back to check the decision sees it without scrolling. */}
        <section aria-label="Vaš zahtev" className="self-start rounded-ui bg-stone p-6 md:p-8 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <RequestPanel />
        </section>
        <dl className="self-start border-t border-line">
          {rights.map(([term, text]) => (
            <div key={term} className="grid gap-1 border-b border-line py-5 md:grid-cols-[220px_minmax(0,1fr)] md:gap-8">
              <dt className="font-bold text-forest">{term}</dt>
              <dd className="text-ink-muted">{text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  )
}
