import { useEffect, useRef, useState } from 'react'
import { Bell, Menu, Search, X } from 'lucide-react'
import type { UserSummary } from '../../types/api'
import { Logo } from '../ui/Logo'
import { ButtonLink } from '../ui/Button'

const mainNav = [
  { href: '#staze', label: 'Staze' },
  { href: '#popularne', label: 'Popularne' },
  { href: '#autori', label: 'Autori' },
  { href: '#prelasci', label: 'Moji prelasci' },
]

function Avatar({ user }: { user: UserSummary }) {
  return (
    <span
      aria-hidden
      className="grid size-9 place-items-center rounded-full bg-stone text-caption font-bold text-forest ring-1 ring-forest/15"
    >
      {user.first_name[0]}
      {user.last_name[0]}
    </span>
  )
}

interface SiteHeaderProps {
  user: UserSummary
  unread: number
}

export function SiteHeader({ user, unread }: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!menuOpen) return
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false)
        menuButton.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])

  const iconLink = 'grid size-11 place-items-center rounded-pill text-ink transition-colors hover:bg-stone'

  return (
    <header
      className={`sticky top-0 z-40 bg-paper transition-[border-color] duration-200 ${
        scrolled || menuOpen ? 'border-b border-line' : 'border-b border-transparent'
      }`}
    >
      <div className="wrap flex h-16 items-center gap-8 md:h-[76px]">
        <a href="#vrh" aria-label="Traily, početna" className="flex min-h-11 items-center">
          <Logo />
        </a>

        <nav aria-label="Glavna navigacija" className="hidden lg:block">
          <ul className="flex items-center gap-7">
            {mainNav.map((item, i) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  aria-current={i === 0 ? 'page' : undefined}
                  className="flex min-h-11 items-center text-[15px] font-medium text-ink-muted underline decoration-transparent decoration-2 underline-offset-[10px] transition-colors hover:text-ink aria-[current=page]:font-bold aria-[current=page]:text-forest aria-[current=page]:decoration-forest"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-1 md:gap-1.5">
          <a href="#pretraga" className={`hidden md:grid ${iconLink}`} aria-label="Pretraga staza">
            <Search aria-hidden className="size-5" />
          </a>
          <a href="#obavestenja" className={`relative ${iconLink}`} aria-label={`Obaveštenja, ${unread} nepročitana`}>
            <Bell aria-hidden className="size-5" />
            {unread > 0 && (
              <span
                aria-hidden
                className="tnum absolute top-1 right-0.5 grid min-w-[19px] place-items-center rounded-full bg-lime px-1 text-[11px] leading-[19px] font-bold text-forest ring-2 ring-paper"
              >
                {unread}
              </span>
            )}
          </a>
          <a
            href="#profil"
            className="hidden min-h-11 items-center gap-2.5 rounded-pill py-1 pr-3 pl-1 transition-colors hover:bg-stone md:flex"
            aria-label="Moj profil"
          >
            <Avatar user={user} />
            <span className="hidden font-semibold text-ink xl:inline">{user.first_name}</span>
          </a>
          <div className="hidden md:block">
            <ButtonLink href="#nova-staza" variant="primary" className="ml-2">
              Objavi stazu
            </ButtonLink>
          </div>
          <button
            ref={menuButton}
            type="button"
            className={`lg:hidden ${iconLink}`}
            aria-expanded={menuOpen}
            aria-controls="mobilni-meni"
            aria-label={menuOpen ? 'Zatvori meni' : 'Otvori meni'}
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? <X aria-hidden className="size-6" /> : <Menu aria-hidden className="size-6" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div id="mobilni-meni" className="fixed inset-x-0 top-16 bottom-0 overflow-y-auto overscroll-contain bg-paper md:top-[76px] lg:hidden">
          <nav aria-label="Meni" className="wrap flex flex-col py-6">
            <ul className="flex flex-col">
              {mainNav.map((item) => (
                <li key={item.href} className="border-b border-line">
                  <a
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className="display flex min-h-16 items-center text-[34px] text-forest"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex items-center gap-3">
              <Avatar user={user} />
              <div>
                <p className="font-semibold text-ink">
                  {user.first_name} {user.last_name}
                </p>
                <a href="#profil" onClick={() => setMenuOpen(false)} className="text-caption font-semibold text-forest underline underline-offset-4">
                  Moj profil
                </a>
              </div>
            </div>
            <ButtonLink href="#nova-staza" variant="primary" className="mt-6 w-full" onClick={() => setMenuOpen(false)}>
              Objavi stazu
            </ButtonLink>
          </nav>
        </div>
      )}
    </header>
  )
}
