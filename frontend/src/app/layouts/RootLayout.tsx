import { useCallback, useState } from 'react'
import { Outlet, ScrollRestoration, useLocation } from 'react-router'
import type { Location } from 'react-router'
import { SiteHeader } from '../../components/layout/SiteHeader'
import { SiteFooter } from '../../components/layout/SiteFooter'
import { MobileTabBar } from '../../components/layout/MobileTabBar'
import { inAdmin } from '../../components/layout/navigation'
import type { Visitor } from '../../components/layout/navigation'
import { can } from '../../auth/permissions'
import { useAuth } from '../../auth/useAuth'
import { photoCredits } from '../../content/photos'

/**
 * Every address opened directly (not through a link) has the router key "default", so without this
 * a new address would start at the scroll position of the previous one and ignore its hash.
 */
const scrollKey = ({ key, pathname, search, hash }: Location) =>
  key === 'default' ? pathname + search + hash : key

/** Shared page chrome: skip link, header, <main> landmark, footer, phone tab bar. */
export function RootLayout() {
  const { status, user, logout, loggingOut } = useAuth()
  const { pathname } = useLocation()
  // The menu is open "for" one path, so any navigation closes it without an effect.
  const [menuPath, setMenuPath] = useState<string | null>(null)
  const menuOpen = menuPath === pathname
  const setMenuOpen = useCallback((open: boolean) => setMenuPath(open ? pathname : null), [pathname])

  const visitor: Visitor =
    status === 'authenticated' && user
      ? { kind: 'member', user, canPublish: can.createTrail(user) }
      : status === 'restoring'
        ? { kind: 'pending' }
        : { kind: 'guest' }

  // AdminLayout brings its own phone tab bar and needs no marketing footer.
  const administration = can.accessAdmin(user) && inAdmin(pathname)

  const handleLogout = useCallback(() => {
    setMenuOpen(false)
    void logout()
  }, [logout, setMenuOpen])

  return (
    // The footer stays at the bottom of the window when a page is shorter than it.
    <div className="flex min-h-dvh flex-col">
      <a
        href="#glavni"
        className="fixed top-2 left-2 z-50 -translate-y-24 rounded-pill bg-forest px-5 py-3 font-semibold text-paper focus:translate-y-0"
      >
        Preskoči na sadržaj
      </a>
      <SiteHeader
        visitor={visitor}
        menuOpen={menuOpen}
        onMenuOpenChange={setMenuOpen}
        onLogout={handleLogout}
        loggingOut={loggingOut}
      />
      <main id="glavni" tabIndex={-1} className="grow pb-14 focus:outline-none md:pb-0">
        <Outlet />
      </main>
      {!administration && (
        <>
          <SiteFooter credits={photoCredits} visitor={visitor} />
          <MobileTabBar visitor={visitor} accountOpen={menuOpen} onAccountClick={() => setMenuOpen(!menuOpen)} />
        </>
      )}
      <ScrollRestoration getKey={scrollKey} />
    </div>
  )
}
