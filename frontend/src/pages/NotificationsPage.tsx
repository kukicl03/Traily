// `/obavestenja` (RequireAuth): everything GET /notifications keeps, newest first, under its day. While
// that route answers 501, the page shows what has arrived live since it was opened, and says so.
import { useEffect, useRef } from 'react'
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import { isNotImplemented } from '../api/errors'
import { paths } from '../app/paths'
import { dismissRealtimeToasts } from '../app/toast'
import { useAuth } from '../auth/useAuth'
import { EmptyState } from '../components/feedback/EmptyState'
import { ErrorState } from '../components/feedback/ErrorState'
import { LoadingRegion, Skeleton } from '../components/feedback/Skeleton'
import { FormAlert } from '../components/feedback/SuccessStatus'
import { Button, ButtonLinkTo } from '../components/ui/Button'
import { ChoiceChip } from '../components/ui/Chip'
import { markSeen } from '../features/notifications/cache'
import { useMarkAllRead, useMarkRead } from '../features/notifications/mutations'
import { HistoryNote, OutageNote } from '../features/notifications/NotificationNotes'
import { NotificationRow, RoleRequestRow } from '../features/notifications/NotificationRow'
import { historyQuery } from '../features/notifications/queries'
import { countLabel } from '../features/notifications/text'
import { useNotifications } from '../features/notifications/useNotifications'
import { errorMessage } from '../i18n/errors'
import { formatDate } from '../lib/format'
import type { Notification, User } from '../types/api'

const link = 'font-semibold text-forest underline underline-offset-4 hover:decoration-2'

function dayLabel(iso: string): string {
  const day = formatDate(iso)
  const now = new Date()
  if (day === formatDate(now.toISOString())) return 'Danas'
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 12)
  return day === formatDate(yesterday.toISOString()) ? 'Juče' : day
}

function byDay(items: Notification[]): [string, Notification[]][] {
  const days = new Map<string, Notification[]>()
  for (const n of items) {
    const day = dayLabel(n.created_at)
    days.set(day, [...(days.get(day) ?? []), n])
  }
  return [...days]
}

function Notifications({ user }: { user: User }) {
  const queryClient = useQueryClient()
  const [params, setParams] = useSearchParams()
  const onlyUnread = params.get('prikaz') === 'neprocitana'
  const history = useInfiniteQuery(historyQuery(user.id, onlyUnread))
  const { items: newest, roleRequests, unread, count } = useNotifications(user)
  const markRead = useMarkRead(user.id)
  const markAll = useMarkAllRead(user.id)
  const list = useRef<HTMLDivElement>(null)

  useEffect(() => markSeen(queryClient, user.id), [count, queryClient, user.id])
  // What the toasts say is in the list they would cover.
  useEffect(dismissRealtimeToasts, [])

  const stored = history.data !== undefined
  // A row that arrived between two requests moves another one onto the next page: one row per id.
  const items = history.data
    ? [...new Map(history.data.pages.flatMap((page) => page.items).map((n) => [n.id, n])).values()]
    : newest
  const focusList = () => list.current?.focus({ preventScroll: true })
  const failed = markRead.error ?? markAll.error
  const broken = history.isError && !isNotImplemented(history.error)

  return (
    <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-10 md:mt-12 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-20">
      <div className="min-w-0">
        {stored && (
          <div className="mb-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <fieldset className="flex flex-wrap gap-2">
              <legend className="sr-only">Prikaz obaveštenja</legend>
              <ChoiceChip name="prikaz" value="sva" checked={!onlyUnread} onSelect={() => setParams({}, { replace: true })}>
                Sva
              </ChoiceChip>
              <ChoiceChip
                name="prikaz"
                value="neprocitana"
                checked={onlyUnread}
                onSelect={() => setParams({ prikaz: 'neprocitana' }, { replace: true })}
              >
                Nepročitana
              </ChoiceChip>
            </fieldset>
            {unread > 0 && (
              <div className="flex flex-wrap items-center gap-x-4">
                <p className="tnum text-small text-ink-muted">{countLabel(unread, true)}</p>
                <Button
                  variant="tertiary"
                  className="max-md:-ml-5"
                  onClick={() => {
                    markAll.mutate()
                    focusList()
                  }}
                >
                  Označi sve kao pročitano
                </Button>
              </div>
            )}
          </div>
        )}
        <FormAlert className="mb-6">{failed && `Obaveštenja nisu označena. ${errorMessage(failed)}`}</FormAlert>

        <div ref={list} tabIndex={-1} role="group" aria-label="Lista obaveštenja" className="focus:outline-none">
          {roleRequests.length > 0 && !onlyUnread && (
            <section aria-labelledby="zahtevi-naslov" className="mb-10">
              <h2 id="zahtevi-naslov" className="display border-b border-line pb-3 text-h3 text-forest">
                Zahtevi za ulogu autora
              </h2>
              <ul className="divide-y divide-line">
                {roleRequests.map((request) => (
                  <li key={request.id}>
                    <RoleRequestRow request={request} />
                  </li>
                ))}
              </ul>
            </section>
          )}
          {history.isPending && items.length === 0 ? (
            <LoadingRegion label="Učitavamo obaveštenja…" className="flex flex-col gap-4">
              <Skeleton className="h-8 w-32" />
              <Skeleton className="h-20" />
              <Skeleton className="h-20" />
              <Skeleton className="h-20" />
            </LoadingRegion>
          ) : broken && items.length === 0 ? (
            <ErrorState error={history.error} onRetry={() => void history.refetch()} title="Obaveštenja nisu učitana" />
          ) : items.length === 0 ? (
            onlyUnread ? (
              <EmptyState title="Nemate nepročitanih obaveštenja">Ona koja ste pročitali su pod „Sva“.</EmptyState>
            ) : roleRequests.length > 0 ? null : (
              <EmptyState
                title="Nemate novih obaveštenja"
                action={
                  <ButtonLinkTo to={paths.trails} variant="primary">
                    Otvori registar staza
                  </ButtonLinkTo>
                }
              >
                Na strani staze izaberite „Prati stazu“ i ovde će stizati novi prelasci i upozorenja o nevremenu.
              </EmptyState>
            )
          ) : (
            byDay(items).map(([day, notifications], i) => (
              <section key={day} aria-labelledby={`dan-${i}`} className="mb-10">
                <h2 id={`dan-${i}`} className="display tnum border-b border-line pb-3 text-h3 text-forest">
                  {day}
                </h2>
                <ul className="divide-y divide-line">
                  {notifications.map((n) => (
                    <li key={n.id}>
                      <NotificationRow
                        notification={n}
                        stored={stored}
                        onOpen={(opened) => {
                          if (stored && !opened.is_read) markRead.mutate(opened)
                        }}
                        onMarkRead={(read) => {
                          markRead.mutate(read)
                          focusList()
                        }}
                      />
                    </li>
                  ))}
                </ul>
              </section>
            ))
          )}
          {history.isFetchNextPageError && (
            <FormAlert className="mb-4">{`Starija obaveštenja nisu učitana. ${errorMessage(history.error)}`}</FormAlert>
          )}
          {history.hasNextPage && (
            <Button onClick={() => void history.fetchNextPage()} aria-busy={history.isFetchingNextPage || undefined}>
              {history.isFetchingNextPage ? 'Učitavamo…' : 'Prikaži starija'}
            </Button>
          )}
        </div>
      </div>

      <aside aria-label="O obaveštenjima" className="self-start border-t-2 border-forest pt-5 text-small text-ink-muted lg:sticky lg:top-28">
        <p>
          Obaveštenja stižu za staze koje pratite. Listu menjate na strani{' '}
          <Link to={paths.followed} className={link}>
            Praćene staze
          </Link>
          .
        </p>
        <OutageNote className="mt-4 border-t border-line pt-4" />
        {!stored && !(broken && items.length === 0) && <HistoryNote error={history.error} className="mt-4 border-t border-line pt-4" />}
      </aside>
    </div>
  )
}

export default function NotificationsPage() {
  const { user } = useAuth()
  return (
    <div className="wrap pt-8 pb-16 md:pt-14 md:pb-24">
      <title>Obaveštenja – Traily</title>
      <h1 className="display text-h2-sm leading-[0.98] text-forest md:text-[64px]">Obaveštenja</h1>
      {user && <Notifications key={user.id} user={user} />}
    </div>
  )
}
