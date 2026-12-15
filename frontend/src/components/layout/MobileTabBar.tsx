import { Link, useLocation } from 'react-router'
import { LogIn, Map, Search, User, UserPlus } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { paths } from '../../app/paths'
import type { Visitor } from './navigation'

interface TabBarProps {
  visitor: Visitor
  /** Members: the "Nalog" tab opens the full-screen menu (account, publish, logout). */
  accountOpen: boolean
  onAccountClick: () => void
}

const tab =
  'relative flex min-h-14 w-full flex-col items-center justify-center gap-1 text-label text-ink-muted font-semibold aria-[current=page]:font-bold aria-[current=page]:text-forest aria-expanded:font-bold aria-expanded:text-forest'

function CurrentBar() {
  return <span aria-hidden className="absolute top-0 left-1/2 h-[3px] w-8 -translate-x-1/2 rounded-b-tag bg-forest" />
}

function TabLink({ to, label, icon: Icon, current, route }: { to: string; label: string; icon: LucideIcon; current: boolean; route: boolean }) {
  const content = (
    <>
      <Icon aria-hidden className="size-5" />
      {label}
      {current && <CurrentBar />}
    </>
  )
  // Home-section links stay plain anchors (in-page hash navigation); app routes use the router.
  return route ? (
    <Link to={to} aria-current={current ? 'page' : undefined} className={tab}>
      {content}
    </Link>
  ) : (
    <a href={to} aria-current={current ? 'page' : undefined} className={tab}>
      {content}
    </a>
  )
}

/** Bottom bar on phones (DESIGN.md, Navigation). */
export function MobileTabBar({ visitor, accountOpen, onAccountClick }: TabBarProps) {
  const { pathname } = useLocation()

  return (
    <nav
      aria-label="Brza navigacija"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className={`grid ${visitor.kind === 'guest' ? 'grid-cols-4' : 'grid-cols-3'}`}>
        <li>
          <TabLink to="/#staze" label="Staze" icon={Map} current={pathname === paths.home} route={false} />
        </li>
        <li>
          <TabLink to="/#pretraga" label="Pretraga" icon={Search} current={false} route={false} />
        </li>
        {visitor.kind === 'guest' && (
          <>
            <li>
              <TabLink to={paths.login} label="Prijava" icon={LogIn} current={pathname === paths.login} route />
            </li>
            <li>
              <TabLink to={paths.register} label="Registracija" icon={UserPlus} current={pathname === paths.register} route />
            </li>
          </>
        )}
        {visitor.kind === 'member' && (
          <li>
            <button type="button" className={tab} aria-expanded={accountOpen} aria-controls="mobilni-meni" onClick={onAccountClick}>
              <User aria-hidden className="size-5" />
              Nalog
              {accountOpen && <CurrentBar />}
            </button>
          </li>
        )}
        {visitor.kind === 'pending' && <li aria-hidden />}
      </ul>
    </nav>
  )
}
