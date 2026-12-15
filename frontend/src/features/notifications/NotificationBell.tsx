// The bell in the header. From 768 px it opens the newest notifications; on a phone it leads to the
// page, where there is room for them.
import { useEffect, useId } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Bell } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { isNotImplemented } from '../../api/errors'
import { paths } from '../../app/paths'
import { dismissRealtimeToasts } from '../../app/toast'
import { LoadingRegion, Skeleton } from '../../components/feedback/Skeleton'
import { Button } from '../../components/ui/Button'
import { useDisclosure } from '../../components/ui/useDisclosure'
import { errorMessage } from '../../i18n/errors'
import type { User } from '../../types/api'
import { markSeen } from './cache'
import { useMarkAllRead, useMarkRead } from './mutations'
import { HistoryNote, OutageNote } from './NotificationNotes'
import { NotificationRow, RoleRequestRow } from './NotificationRow'
import { countLabel } from './text'
import { useNotifications } from './useNotifications'

const bell =
  'relative size-11 place-items-center rounded-pill text-ink transition-colors hover:bg-stone aria-expanded:bg-stone aria-[current=page]:bg-stone'

function Badge({ count }: { count: number }) {
  if (count === 0) return null
  return (
    <span
      aria-hidden
      className="tnum absolute top-0.5 right-0 grid h-5 min-w-5 place-items-center rounded-pill bg-lime px-1 text-label font-bold text-forest ring-2 ring-paper"
    >
      {count > 99 ? '99+' : count}
    </span>
  )
}

export function NotificationBell({ user }: { user: User }) {
  const { open, setOpen, root, button, onBlur } = useDisclosure()
  const { pathname } = useLocation()
  const queryClient = useQueryClient()
  const id = useId()
  const { recent, stored, items, roleRequests, unread, count } = useNotifications(user)
  const markRead = useMarkRead(user.id)
  const markAll = useMarkAllRead(user.id)
  const label = count > 0 ? `Obaveštenja, ${countLabel(count, stored)}` : 'Obaveštenja'
  const failed = markRead.error ?? markAll.error

  // The panel has what the toasts say, and they would cover it.
  useEffect(() => {
    if (open) dismissRealtimeToasts()
  }, [open])

  // Whatever arrives while the panel is open has been seen as well.
  useEffect(() => {
    if (open) markSeen(queryClient, user.id)
  }, [open, count, queryClient, user.id])

  const focusPanel = () => document.getElementById(`${id}-panel`)?.focus({ preventScroll: true })
  const empty = items.length === 0 && roleRequests.length === 0

  return (
    <>
      <Link
        to={paths.notifications}
        aria-label={label}
        aria-current={pathname === paths.notifications ? 'page' : undefined}
        className={`grid md:hidden ${bell}`}
      >
        <Bell aria-hidden className="size-5" />
        <Badge count={count} />
      </Link>

      <div ref={root} className="relative hidden md:block" onBlur={onBlur}>
        <button
          ref={button}
          type="button"
          aria-label={label}
          aria-expanded={open}
          aria-controls={`${id}-panel`}
          onClick={() => setOpen((o) => !o)}
          className={`grid ${bell}`}
        >
          <Bell aria-hidden className="size-5" />
          <Badge count={count} />
        </button>

        <section
          id={`${id}-panel`}
          aria-labelledby={`${id}-naslov`}
          tabIndex={-1}
          hidden={!open}
          className="absolute top-full right-0 z-50 mt-2 w-[400px] rounded-ui border border-line bg-paper shadow-float focus:outline-none"
        >
          {open && (
            <>
              <div className="flex min-h-14 items-center justify-between gap-3 border-b border-line pr-2 pl-4">
                <h2 id={`${id}-naslov`} className="display text-[22px] text-forest">
                  Obaveštenja
                </h2>
                {stored && unread > 0 && (
                  <Button
                    variant="tertiary"
                    className="text-caption"
                    onClick={() => {
                      markAll.mutate()
                      focusPanel()
                    }}
                  >
                    Označi sve kao pročitano
                  </Button>
                )}
              </div>
              <OutageNote className="border-b border-line px-4 py-3" />
              {failed && (
                <p role="alert" className="border-b border-line px-4 py-3 text-caption font-semibold text-danger">
                  Obaveštenja nisu označena. {errorMessage(failed)}
                </p>
              )}
              <div className="max-h-[min(480px,calc(100dvh-220px))] overflow-y-auto overscroll-contain">
                {recent.isPending && empty ? (
                  <LoadingRegion label="Učitavamo obaveštenja…" className="flex flex-col gap-3 p-4">
                    <Skeleton className="h-16" />
                    <Skeleton className="h-16" />
                  </LoadingRegion>
                ) : empty ? (
                  <p className="px-4 py-6 text-ink-muted">
                    {recent.error && !isNotImplemented(recent.error) ? 'Nema obaveštenja za prikaz.' : 'Nemate novih obaveštenja.'}
                  </p>
                ) : (
                  <ul className="divide-y divide-line p-1">
                    {roleRequests.map((request) => (
                      <li key={`zahtev-${request.id}`}>
                        <RoleRequestRow request={request} />
                      </li>
                    ))}
                    {items.slice(0, 10).map((n) => (
                      <li key={n.id}>
                        <NotificationRow
                          notification={n}
                          stored={stored}
                          onOpen={(opened) => {
                            if (stored && !opened.is_read) markRead.mutate(opened)
                            setOpen(false)
                          }}
                          onMarkRead={(read) => {
                            markRead.mutate(read)
                            focusPanel()
                          }}
                        />
                      </li>
                    ))}
                  </ul>
                )}
                <HistoryNote error={stored ? null : recent.error} className="border-t border-line px-4 py-3" />
              </div>
              <div className="border-t border-line px-4 py-1">
                <Link
                  to={paths.notifications}
                  onClick={() => setOpen(false)}
                  className="inline-flex min-h-11 items-center text-small font-semibold text-forest underline underline-offset-4 hover:decoration-2"
                >
                  Sva obaveštenja
                </Link>
              </div>
            </>
          )}
        </section>
      </div>
    </>
  )
}
