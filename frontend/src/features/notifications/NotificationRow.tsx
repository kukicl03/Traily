// One notification. The kind is said in words, so neither the colour nor the icon is needed to tell
// a warning from a crossing; unread is said to screen readers too.
import { Check, Footprints, PenLine } from 'lucide-react'
import { Link } from 'react-router'
import { paths } from '../../app/paths'
import { stormIcon } from '../../components/weather/stormIcon'
import { formatMoment } from '../../lib/format'
import type { Notification, RoleRequest } from '../../types/api'
import { notificationLine, typeLabel, useTrailName } from './text'

const title = 'font-bold wrap-anywhere text-forest'
const titleLink = `${title} underline decoration-transparent underline-offset-4 transition-[text-decoration-color] hover:decoration-current`

interface NotificationRowProps {
  notification: Notification
  /** The title was followed (the panel closes, the notification counts as read). */
  onOpen: (n: Notification) => void
  /** Missing while the Engine keeps no read state. */
  onMarkRead?: (n: Notification) => void
  /** Without the read state nothing can be called unread. */
  stored: boolean
}

export function NotificationRow({ notification: n, onOpen, onMarkRead, stored }: NotificationRowProps) {
  const { name, gone } = useTrailName(n.trail_id)
  const storm = n.type === 'storm_warning'
  const Icon = storm ? stormIcon[n.data.storm_kind] : n.type === 'new_transit' ? Footprints : PenLine
  const unread = stored && !n.is_read

  return (
    <article className={`grid grid-cols-[20px_minmax(0,1fr)] gap-x-3 px-4 py-4 ${storm ? 'rounded-ui bg-warning-bg' : ''}`}>
      <Icon aria-hidden className={`mt-0.5 size-5 ${storm ? 'text-warning' : 'text-forest'}`} />
      <div className="min-w-0">
        <p className={`flex items-start justify-between gap-3 text-caption font-semibold ${storm ? 'text-warning' : 'text-ink-muted'}`}>
          <span>
            {unread && <span className="sr-only">Nepročitano. </span>}
            {typeLabel(n)}
          </span>
          <span className="flex shrink-0 items-center gap-2">
            <time dateTime={n.created_at} className={`tnum font-medium ${storm ? 'text-ink' : ''}`}>
              {formatMoment(n.created_at)}
            </time>
            {unread && (
              <span aria-hidden className="grid size-3.5 place-items-center rounded-pill bg-forest">
                <span className="size-1.5 rounded-pill bg-lime" />
              </span>
            )}
          </span>
        </p>
        <p className="mt-0.5">
          {n.type === 'role_decision' ? (
            <Link to={paths.becomeAuthor} className={titleLink} onClick={() => onOpen(n)}>
              Uloga autora
            </Link>
          ) : gone || n.trail_id === null ? (
            <span className={title}>Staza više ne postoji</span>
          ) : (
            <Link to={paths.trail(n.trail_id)} className={titleLink} onClick={() => onOpen(n)}>
              {name ?? 'Staza koju pratite'}
            </Link>
          )}
        </p>
        <p className={`text-small wrap-anywhere ${unread ? 'font-semibold text-ink' : storm ? 'text-ink' : 'text-ink-muted'}`}>
          {notificationLine(n)}
        </p>
        {n.type === 'role_decision' && n.data.status === 'rejected' && n.data.rejection_reason && (
          <p className="mt-1 text-small wrap-anywhere whitespace-pre-line text-ink">{n.data.rejection_reason}</p>
        )}
        {unread && onMarkRead && (
          <button
            type="button"
            onClick={() => onMarkRead(n)}
            className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-pill px-2 text-caption font-semibold text-forest underline decoration-transparent underline-offset-4 hover:decoration-current"
          >
            <Check aria-hidden className="size-4" />
            Označi kao pročitano
          </button>
        )}
      </div>
    </article>
  )
}

/** For administrators; decided on `/admin/zahtevi`. */
export function RoleRequestRow({ request }: { request: RoleRequest }) {
  return (
    <article className="grid grid-cols-[20px_minmax(0,1fr)] gap-x-3 px-4 py-4">
      <PenLine aria-hidden className="mt-0.5 size-5 text-forest" />
      <div className="min-w-0">
        <p className="flex items-start justify-between gap-3 text-caption font-semibold text-ink-muted">
          Zahtev za ulogu autora
          <time dateTime={request.created_at} className="tnum shrink-0 font-medium">
            {formatMoment(request.created_at)}
          </time>
        </p>
        <p className="mt-0.5">
          <Link to={paths.adminRoleRequests} className={titleLink}>
            {request.user.first_name} {request.user.last_name}
          </Link>
        </p>
        <p className="text-small wrap-anywhere text-ink-muted">{request.user.email}</p>
      </div>
    </article>
  )
}
