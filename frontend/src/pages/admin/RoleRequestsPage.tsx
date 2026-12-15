// `/admin/zahtevi` (SPEC §3.2): requests for the author role by state, and the decision. New requests
// and other administrators' decisions arrive over the socket (NotificationSync refreshes the lists);
// an open dialog keeps its own request, so a change of the list never moves it to somebody else.
import { useRef, useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import { isNotImplemented } from '../../api/errors'
import { useAuth } from '../../auth/useAuth'
import { EmptyState } from '../../components/feedback/EmptyState'
import { ErrorState } from '../../components/feedback/ErrorState'
import { LoadingRegion, Skeleton } from '../../components/feedback/Skeleton'
import { SuccessStatus } from '../../components/feedback/SuccessStatus'
import { Avatar } from '../../components/ui/Avatar'
import { Button } from '../../components/ui/Button'
import { ChoiceChip } from '../../components/ui/Chip'
import { Pagination } from '../../components/ui/Pagination'
import { AdminHeading, Email } from '../../features/admin/AdminPage'
import { ApproveDialog, RejectDialog } from '../../features/admin/DecisionDialogs'
import { useDecide } from '../../features/admin/mutations'
import { ADMIN_PER_PAGE, adminRoleRequestsQuery } from '../../features/admin/queries'
import { OutageNote } from '../../features/notifications/NotificationNotes'
import { liveQuery, noNews } from '../../features/notifications/queries'
import { parsePage } from '../../features/trails/filters'
import { formatInt, formatMomentInText, plural } from '../../lib/format'
import { useSocketEvent } from '../../realtime/useRealtime'
import type { RoleRequest, RoleRequestStatus, User } from '../../types/api'

const states: { value: RoleRequestStatus; label: string; empty: string }[] = [
  { value: 'pending', label: 'Na čekanju', empty: 'Nijedan zahtev ne čeka odluku' },
  { value: 'approved', label: 'Odobreni', empty: 'Nema odobrenih zahteva' },
  { value: 'rejected', label: 'Odbijeni', empty: 'Nema odbijenih zahteva' },
]

const nameOf = ({ user }: RoleRequest) => `${user.first_name} ${user.last_name}`

/** Without `onDecide` the row only informs. */
function RequestRow({ request, onDecide }: { request: RoleRequest; onDecide?: (approve: boolean) => void }) {
  const { user, status, created_at, decided_at, rejection_reason } = request
  return (
    <li className="grid gap-x-6 gap-y-3 py-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
      <div className="flex min-w-0 items-start gap-3">
        <Avatar user={user} size={40} />
        <div className="min-w-0">
          <h2 className="font-semibold wrap-anywhere text-ink">{nameOf(request)}</h2>
          <p className="text-caption text-ink-muted">
            <Email>{user.email}</Email>
          </p>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-ink-muted">
            <span className="tnum">
              Poslat <time dateTime={created_at}>{formatMomentInText(created_at)}</time>
            </span>
            {decided_at && (
              <span className="tnum">
                {status === 'approved' ? 'odobren' : 'odbijen'} <time dateTime={decided_at}>{formatMomentInText(decided_at)}</time>
              </span>
            )}
          </p>
        </div>
      </div>
      {onDecide && status === 'pending' && (
        <div className="grid grid-cols-2 gap-2 md:flex">
          <Button onClick={() => onDecide(false)} aria-label={`Odbij zahtev: ${nameOf(request)}`}>
            Odbij
          </Button>
          <Button variant="primary" onClick={() => onDecide(true)} aria-label={`Odobri zahtev: ${nameOf(request)}`}>
            Odobri
          </Button>
        </div>
      )}
      {rejection_reason && (
        <div className="max-w-[70ch] border-l-2 border-line pl-4 md:col-span-2 md:ml-[52px]">
          <p className="text-caption font-bold text-ink">Razlog odbijanja</p>
          <p className="mt-0.5 text-small wrap-anywhere whitespace-pre-line text-ink">{rejection_reason}</p>
        </div>
      )}
    </li>
  )
}

function RoleRequests({ admin }: { admin: User }) {
  const [params, setParams] = useSearchParams()
  const list = useRef<HTMLDivElement>(null)
  const [deciding, setDeciding] = useState<{ request: RoleRequest; approve: boolean; open: boolean } | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const decide = useDecide(admin.id)

  const state = states.find((s) => s.value === params.get('stanje')) ?? states[0]
  const page = parsePage(params)
  const query = useQuery({ ...adminRoleRequestsQuery(state.value, page), placeholderData: keepPreviousData })
  const { data: live = noNews } = useQuery(liveQuery(admin.id))
  // Rows of the previous state are not a preview of this one.
  const data = query.data && !(query.isPlaceholderData && query.data.items.some((r) => r.status !== state.value)) ? query.data : undefined

  const show = (status: RoleRequestStatus, to = 1) => {
    const out = new URLSearchParams()
    if (status !== 'pending') out.set('stanje', status)
    if (to > 1) out.set('strana', String(to))
    setNotice(null)
    setParams(out, { preventScrollReset: true, replace: to === 1 })
  }
  const focusList = () => list.current?.focus({ preventScroll: true })

  const finish = (text: string) => {
    decide.reset()
    setDeciding((d) => d && { ...d, open: false })
    if (data?.items.length === 1 && page > 1) show(state.value, page - 1)
    setNotice(text)
    // After the dialog has closed; the button it would return the focus to is gone.
    window.setTimeout(focusList)
  }
  const close = () => {
    if (decide.isPending) return
    decide.reset()
    setDeciding((d) => d && { ...d, open: false })
  }

  // Another administrator has decided the request this one is looking at.
  useSocketEvent('role_request:updated', (updated) => {
    if (!deciding?.open || decide.isPending || updated.id !== deciding.request.id || updated.status === 'pending') return
    finish(`O zahtevu korisnika ${nameOf(updated)} je upravo odlučio drugi administrator.`)
  })

  const missing = isNotImplemented(query.error)
  const dialog = deciding && {
    request: deciding.request,
    pending: decide.isPending,
    error: decide.error,
    onClose: close,
  }

  return (
    <>
      <AdminHeading title="Zahtevi za autore">
        <p role="status" className="tnum text-small text-ink-muted">
          {data && `${formatInt(data.total)} ${plural(data.total, 'zahtev', 'zahteva', 'zahteva')}`}
        </p>
      </AdminHeading>

      <fieldset className="mt-6 flex flex-wrap gap-2">
        <legend className="sr-only">Stanje zahteva</legend>
        {states.map(({ value, label }) => (
          <ChoiceChip key={value} name="stanje" value={value} checked={state.value === value} onSelect={() => show(value)}>
            {label}
          </ChoiceChip>
        ))}
      </fieldset>
      <OutageNote className="mt-4" />
      <SuccessStatus className="mt-6">{notice}</SuccessStatus>

      <div ref={list} tabIndex={-1} role="group" aria-label="Lista zahteva" aria-busy={query.isPlaceholderData} className="mt-6 scroll-mt-28 focus:outline-none">
        {query.isError && !data ? (
          <>
            <ErrorState
              error={query.error}
              onRetry={() => void query.refetch()}
              feature="Lista zahteva za ulogu autora"
              title="Zahtevi nisu učitani"
            />
            {state.value === 'pending' && live.roleRequests.length > 0 && (
              <section aria-labelledby="uzivo-naslov" className="mt-10">
                <h2 id="uzivo-naslov" className="display text-[22px] text-forest">
                  Stigli uživo
                </h2>
                <p className="mt-1 text-small text-ink-muted">
                  Zahtevi primljeni od otvaranja aplikacije.{missing && ' O njima možete da odlučite kada lista bude dostupna.'}
                </p>
                <ul className="mt-3 divide-y divide-line border-y border-line">
                  {live.roleRequests.map((request) => (
                    <RequestRow key={request.id} request={request} />
                  ))}
                </ul>
              </section>
            )}
          </>
        ) : !data ? (
          <LoadingRegion label="Učitavamo zahteve…" className="flex flex-col gap-3">
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
          </LoadingRegion>
        ) : data.items.length === 0 ? (
          data.total > 0 ? (
            <EmptyState title="Ova strana ne postoji" action={<Button onClick={() => show(state.value)}>Prva strana</Button>}>
              Lista zahteva ima manje strana.
            </EmptyState>
          ) : (
            <EmptyState title={state.empty}>
              {state.value === 'pending' && 'Novi zahtev će se pojaviti ovde čim ga neko pošalje.'}
            </EmptyState>
          )
        ) : (
          <>
            <ul className="divide-y divide-line border-y border-line">
              {data.items.map((request) => (
                <RequestRow key={request.id} request={request} onDecide={(approve) => setDeciding({ request, approve, open: true })} />
              ))}
            </ul>
            <div className="mt-6">
              <Pagination
                page={page}
                perPage={ADMIN_PER_PAGE}
                total={data.total}
                label="Stranice zahteva"
                onPageChange={(next) => {
                  show(state.value, next)
                  focusList()
                  list.current?.scrollIntoView({ block: 'start' })
                }}
              />
            </div>
          </>
        )}
      </div>

      {dialog && (
        <>
          <ApproveDialog
            {...dialog}
            open={deciding.open && deciding.approve}
            onApprove={() =>
              decide.mutate(
                { request: deciding.request, approve: true },
                { onSuccess: () => finish(`Zahtev korisnika ${nameOf(deciding.request)} je odobren.`) },
              )
            }
          />
          <RejectDialog
            key={deciding.request.id}
            {...dialog}
            open={deciding.open && !deciding.approve}
            onReject={(reason) =>
              decide.mutate(
                { request: deciding.request, approve: false, reason },
                { onSuccess: () => finish(`Zahtev korisnika ${nameOf(deciding.request)} je odbijen.`) },
              )
            }
          />
        </>
      )}
    </>
  )
}

export default function RoleRequestsPage() {
  const { user } = useAuth()
  return user && <RoleRequests key={user.id} admin={user} />
}
