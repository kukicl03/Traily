import { useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router'
import { LogOut, Menu, Search, X } from 'lucide-react'
import { paths } from '../../app/paths'
import { roleLabel } from '../../i18n/labels'
import { Logo } from '../ui/Logo'
import { Avatar } from '../ui/Avatar'
import { Button, ButtonLinkTo } from '../ui/Button'
import { NotificationBell } from '../../features/notifications/NotificationBell'
import { AccountMenu } from './AccountMenu'
import { accountLinks, inAdmin, isCurrent, mainNav, searchHref } from './navigation'
import type { Visitor } from './navigation'

interface SiteHeaderProps {
  visitor: Visitor
  menuOpen: boolean
  onMenuOpenChange: (open: boolean) => void
  onLogout: () => void
  loggingOut: boolean
}

const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'

export function SiteHeader({ visitor, menuOpen, onMenuOpenChange, onLogout, loggingOut }: SiteHeaderProps) {
  const header = useRef<HTMLElement>(null)
  const menuButton = useRef<HTMLButtonElement>(null)
  const scrolledRef = useRef(false)
  const { pathname } = useLocation()

  // Hairline once the page has scrolled (DOM attribute, no re-render per scroll event).
  useEffect(() => {
    const onScroll = () => {
      const scrolled = window.scrollY > 24
      if (scrolled === scrolledRef.current) return
      scrolledRef.current = scrolled
      header.current?.toggleAttribute('data-scrolled', scrolled)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Full-screen menu: lock page scroll, keep Tab inside the header, Esc closes.
  useEffect(() => {
    if (!menuOpen) return
    document.body.style.overflow = 'hidden'
    header.current?.querySelector<HTMLElement>('#mobilni-meni a, #mobilni-meni button')?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onMenuOpenChange(false)
        menuButton.current?.focus()
        return
      }
      if (e.key !== 'Tab' || !header.current) return
      const items = [...header.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null)
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [menuOpen, onMenuOpenChange])

  const iconLink = 'grid size-11 place-items-center rounded-pill text-ink transition-colors hover:bg-stone'
  const close = () => onMenuOpenChange(false)
  const member = visitor.kind === 'member' ? visitor : null
  const links = mainNav(visitor)

  return (
    <header
      ref={header}
      data-menu-open={menuOpen || undefined}
      className="sticky top-0 z-40 border-b border-transparent bg-paper transition-[border-color] duration-200 data-menu-open:border-line data-scrolled:border-line"
    >
      <div className="wrap flex h-16 items-center gap-8 md:h-[76px]">
        <Link to={paths.home} aria-label="Traily, početna" className="flex min-h-11 items-center">
          <Logo />
        </Link>

        <nav aria-label="Glavna navigacija" className="hidden lg:block">
          <ul className="flex items-center gap-7">
            {links.map((item) => (
              <li key={item.href}>
                <Link
                  to={item.href}
                  aria-current={isCurrent(item.href, pathname) ? 'page' : undefined}
                  className="flex min-h-11 items-center text-small font-medium text-ink-muted underline decoration-transparent decoration-2 underline-offset-[10px] transition-colors hover:text-ink aria-[current=page]:font-bold aria-[current=page]:text-forest aria-[current=page]:decoration-forest"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-1 md:gap-1.5">
          <Link to={searchHref} className={`hidden md:grid ${iconLink}`} aria-label="Pretraga staza">
            <Search aria-hidden className="size-5" />
          </Link>
          {visitor.kind === 'guest' && (
            <div className="hidden items-center gap-2 md:flex">
              <ButtonLinkTo to={paths.login} variant="secondary" className="ml-2">
                Prijava
              </ButtonLinkTo>
              <ButtonLinkTo to={paths.register} variant="primary">
                Registracija
              </ButtonLinkTo>
            </div>
          )}
          {member && (
            <>
              <NotificationBell key={member.user.id} user={member.user} />
              <AccountMenu user={member.user} onLogout={onLogout} loggingOut={loggingOut} />
              {/* Not on the form itself, where the same words send the trail, nor in administration. */}
              {member.canPublish && pathname !== paths.trailNew && !inAdmin(pathname) && (
                <div className="hidden md:block">
                  <ButtonLinkTo to={paths.trailNew} variant="primary" className="ml-2">
                    Objavi stazu
                  </ButtonLinkTo>
                </div>
              )}
            </>
          )}
          <button
            ref={menuButton}
            type="button"
            className={`lg:hidden ${iconLink}`}
            aria-expanded={menuOpen}
            aria-controls="mobilni-meni"
            aria-label={menuOpen ? 'Zatvori meni' : 'Otvori meni'}
            onClick={() => onMenuOpenChange(!menuOpen)}
          >
            {menuOpen ? <X aria-hidden className="size-6" /> : <Menu aria-hidden className="size-6" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div id="mobilni-meni" className="fixed inset-x-0 top-16 bottom-0 overflow-y-auto overscroll-contain bg-paper md:top-[76px] lg:hidden">
          <nav aria-label="Meni" className="wrap flex flex-col py-6">
            <ul className="flex flex-col">
              {links.map((item) => (
                <li key={item.href} className="border-b border-line">
                  <Link
                    to={item.href}
                    onClick={close}
                    aria-current={isCurrent(item.href, pathname) ? 'page' : undefined}
                    className="display flex min-h-16 items-center text-[34px] text-forest underline decoration-transparent decoration-2 underline-offset-8 aria-[current=page]:decoration-forest"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>

            {member && (
              <>
                <div className="mt-8 flex items-center gap-3">
                  <Avatar user={member.user} />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">
                      {member.user.first_name} {member.user.last_name}
                    </p>
                    <p className="text-caption text-ink-muted">{roleLabel[member.user.role]}</p>
                  </div>
                </div>
                <ul className="mt-4 grid grid-cols-2 gap-x-4">
                  {/* What the large links above already have is not repeated. */}
                  {accountLinks(member.user).filter(({ to }) => !links.some((l) => l.href === to)).map(({ to, label, icon: Icon }) => (
                    <li key={to}>
                      <Link
                        to={to}
                        onClick={close}
                        aria-current={pathname === to ? 'page' : undefined}
                        className="flex min-h-12 items-center gap-2.5 font-semibold text-forest underline decoration-transparent underline-offset-4 hover:decoration-current aria-[current=page]:decoration-current"
                      >
                        <Icon aria-hidden className="size-4 shrink-0" />
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
                {member.canPublish && (
                  <ButtonLinkTo to={paths.trailNew} variant="primary" className="mt-6 w-full" onClick={close}>
                    Objavi stazu
                  </ButtonLinkTo>
                )}
                <Button
                  variant="secondary"
                  className="mt-3 w-full"
                  icon={<LogOut aria-hidden className="size-4" />}
                  onClick={onLogout}
                  disabled={loggingOut}
                >
                  {loggingOut ? 'Odjavljivanje…' : 'Odjavi se'}
                </Button>
              </>
            )}
            {visitor.kind === 'guest' && (
              <div className="mt-8 flex flex-col gap-3">
                <ButtonLinkTo to={paths.register} variant="primary" className="w-full" onClick={close}>
                  Registracija
                </ButtonLinkTo>
                <ButtonLinkTo to={paths.login} variant="secondary" className="w-full" onClick={close}>
                  Prijava
                </ButtonLinkTo>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  )
}
