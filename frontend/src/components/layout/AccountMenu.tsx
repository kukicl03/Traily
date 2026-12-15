// Account disclosure in the header (≥ 768 px): avatar button → panel with who is logged in,
// role-specific links and logout. Closes on Esc (focus returns to the button), outside click,
// focus leaving the menu, and navigation.
import { useId } from 'react'
import { Link, useLocation } from 'react-router'
import { ChevronDown, LogOut } from 'lucide-react'
import type { User } from '../../types/api'
import { roleLabel } from '../../i18n/labels'
import { Avatar } from '../ui/Avatar'
import { useDisclosure } from '../ui/useDisclosure'
import { accountLinks } from './navigation'

interface AccountMenuProps {
  user: User
  onLogout: () => void
  loggingOut: boolean
}

const item =
  'flex min-h-11 w-full items-center gap-3 rounded-ui px-3 text-left text-small font-semibold text-ink transition-colors hover:bg-stone aria-[current=page]:bg-stone aria-[current=page]:text-forest disabled:cursor-not-allowed disabled:opacity-60'

export function AccountMenu({ user, onLogout, loggingOut }: AccountMenuProps) {
  const { pathname } = useLocation()
  const { open, setOpen, root, button, onBlur } = useDisclosure()
  const id = useId()

  return (
    <div
      ref={root}
      className="relative hidden md:block"
      onBlur={onBlur}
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
          {accountLinks(user).map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <Link to={to} className={item} aria-current={pathname === to ? 'page' : undefined} onClick={() => setOpen(false)}>
                <Icon aria-hidden className="size-4 text-forest" />
                {label}
              </Link>
            </li>
          ))}
          <li className="mt-2 border-t border-line pt-2">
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
