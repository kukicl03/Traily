// Account disclosure in the header (≥ 768 px): avatar button → panel with who is logged in,
// role-specific links and logout. Closes on Esc (focus returns to the button), outside click,
// focus leaving the menu, and navigation.
import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router'
import { ChevronDown, LogOut, Mountain, ShieldCheck } from 'lucide-react'
import type { User } from '../../types/api'
import { roleLabel } from '../../i18n/labels'
import { Avatar } from '../ui/Avatar'

interface AccountMenuProps {
  user: User
  myTrailsHref?: string
  adminHref?: string
  onLogout: () => void
  loggingOut: boolean
}

const item =
  'flex min-h-11 w-full items-center gap-3 rounded-ui px-3 text-left text-small font-semibold text-ink transition-colors hover:bg-stone disabled:cursor-not-allowed disabled:opacity-60'

export function AccountMenu({ user, myTrailsHref, adminHref, onLogout, loggingOut }: AccountMenuProps) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const id = useId()

  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        button.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div
      ref={root}
      className="relative hidden md:block"
      onBlur={(e) => {
        if (!root.current?.contains(e.relatedTarget as Node | null)) setOpen(false)
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        aria-label={`Nalog: ${user.first_name} ${user.last_name}`}
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-11 items-center gap-2.5 rounded-pill py-1 pr-3 pl-1 transition-colors hover:bg-stone aria-expanded:bg-stone"
      >
        <Avatar user={user} />
        <span className="hidden font-semibold text-ink xl:inline">{user.first_name}</span>
        <ChevronDown aria-hidden className="size-4 text-ink-muted" />
      </button>

      <div
        id={`${id}-panel`}
        hidden={!open}
        className="absolute top-full right-0 z-50 mt-2 w-72 rounded-ui border border-line bg-paper p-2 shadow-float"
      >
        <div className="px-3 pt-2 pb-3">
          <p className="truncate font-semibold text-ink">
            {user.first_name} {user.last_name}
          </p>
          <p className="truncate text-caption text-ink-muted">{user.email}</p>
          <p className="mt-1.5 text-caption font-bold text-forest">{roleLabel[user.role]}</p>
        </div>
        <ul className="flex flex-col border-t border-line pt-2">
          {myTrailsHref && (
            <li>
              <Link to={myTrailsHref} className={item} onClick={() => setOpen(false)}>
                <Mountain aria-hidden className="size-4 text-forest" />
                Moje staze
              </Link>
            </li>
          )}
          {adminHref && (
            <li>
              <Link to={adminHref} className={item} onClick={() => setOpen(false)}>
                <ShieldCheck aria-hidden className="size-4 text-forest" />
                Administracija
              </Link>
            </li>
          )}
          <li>
            <button type="button" className={item} onClick={onLogout} disabled={loggingOut}>
              <LogOut aria-hidden className="size-4 text-forest" />
              {loggingOut ? 'Odjavljivanje…' : 'Odjavi se'}
            </button>
          </li>
        </ul>
      </div>
    </div>
  )
}
