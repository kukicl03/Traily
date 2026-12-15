import { Outlet, ScrollRestoration } from 'react-router'
import { SiteHeader } from '../../components/layout/SiteHeader'
import { SiteFooter } from '../../components/layout/SiteFooter'
import { MobileTabBar } from '../../components/layout/MobileTabBar'
// TEMPORARY (until phase 2/3): the header user, unread count and photo credits still come from
// the prototype. Phase 2 replaces `currentUser` / `unreadNotifications` with useAuth();
// phase 3 removes `src/prototype/` together with the credits.
import { currentUser, photoCredits, unreadNotifications } from '../../prototype/mockData'

/** Shared page chrome: skip link, header, <main> landmark, footer, phone tab bar. */
export function RootLayout() {
  return (
    <>
      <a
        href="#glavni"
        className="fixed top-2 left-2 z-50 -translate-y-24 rounded-pill bg-forest px-5 py-3 font-semibold text-paper focus:translate-y-0"
      >
        Preskoči na sadržaj
      </a>
      <SiteHeader user={currentUser} unread={unreadNotifications} />
      <main id="glavni" tabIndex={-1} className="pb-14 focus:outline-none md:pb-0">
        <Outlet />
      </main>
      <SiteFooter credits={photoCredits} />
      <MobileTabBar unread={unreadNotifications} />
      <ScrollRestoration />
    </>
  )
}
