// The only way the app shows a toast (DESIGN.md §11: real-time events only). The text is Serbian and
// built by the caller from `type` + `data`, never from the Engine's `title` / `message`.
import { Footprints, PenLine } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router'
import { stormIcon } from '../components/weather/stormIcon'
import type { StormKind } from '../types/api'

/** Only signed-in users get toasts, so the library is not part of what every visitor downloads. */
let sonner: Promise<typeof import('sonner') | null> | undefined
/** null when it cannot be loaded: the event is still in the list of notifications. */
export const loadSonner = () => (sonner ??= import('sonner').catch(() => null))

type ToastKind = StormKind | 'new_transit' | 'role_decision' | 'role_request'

const icons: Record<ToastKind, LucideIcon> = {
  new_transit: Footprints,
  role_decision: PenLine,
  role_request: PenLine,
  ...stormIcon,
}

interface RealtimeToast {
  /** Stable id from the Engine, so one event never stands on the screen twice. */
  id: string
  kind: ToastKind
  title: string
  /** The trail it is about. */
  subject?: string
  description: string
  link?: { to: string; label: string; onOpen?: () => void }
}

export async function showRealtimeToast({ id, kind, title, subject, description, link }: RealtimeToast) {
  const toast = (await loadSonner())?.toast
  if (!toast) return
  const Icon = icons[kind]
  const warning = kind in stormIcon
  toast(title, {
    id,
    // A warning asks to be read; a crossing only passes by. Both stay in the list of notifications.
    duration: warning ? 20_000 : 6_000,
    icon: <Icon aria-hidden className="size-5" />,
    description: (
      <>
        {subject && <span className="line-clamp-2 font-semibold wrap-anywhere text-ink">{subject}</span>}
        <span className="block wrap-anywhere">{description}</span>
        {link && (
          <Link
            to={link.to}
            onClick={() => {
              toast.dismiss(id)
              link.onOpen?.()
            }}
            className="inline-flex min-h-11 items-center font-semibold text-forest underline underline-offset-4 hover:decoration-2"
          >
            {link.label}
          </Link>
        )}
      </>
    ),
    classNames: warning
      ? { toast: 'border-warning/50! bg-warning-bg!', title: 'text-warning!', icon: 'text-warning!', description: 'text-ink!' }
      : undefined,
  })
}

/** A toast belongs to the session it arrived in. */
export const dismissRealtimeToasts = () => void sonner?.then((loaded) => loaded?.toast.dismiss())
