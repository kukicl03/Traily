// The administrator's part of the site (DESIGN.md, Navigation): the same header, with its own menu.
// One list of links in three places: a tab bar on phones, a row from 768 px, a side menu from 1024.
import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { FileText, Inbox, LayoutDashboard, UsersRound } from 'lucide-react'
import { Link, Outlet, useLocation } from 'react-router'
import { isApiError } from '../../api/errors'
import { queryKeys } from '../../api/queryKeys'
import { usePendingCount } from '../../features/admin/usePendingCount'
import { paths } from '../paths'

const links = [
  { to: paths.admin, label: 'Pregled', icon: LayoutDashboard },
  { to: paths.adminUsers, label: 'Korisnici', icon: UsersRound },
  { to: paths.adminRoleRequests, label: 'Zahtevi', full: 'Zahtevi za autore', icon: Inbox },
  { to: paths.adminReports, label: 'Izveštaji', icon: FileText },
]

const linkClass =
  'relative flex min-h-14 flex-col items-center justify-center gap-1 text-label font-semibold text-ink-muted transition-colors hover:text-ink ' +
  'aria-[current=page]:font-bold aria-[current=page]:text-forest ' +
  'md:min-h-12 md:flex-row md:gap-2.5 md:text-small lg:min-h-11 lg:justify-start lg:pl-4'

/** 3 px on top of a phone tab, 2 px under the row, 2 px left of the side menu. */
const markClass =
  'absolute top-0 left-1/2 h-[3px] w-8 -translate-x-1/2 bg-forest md:top-auto md:bottom-[-1px] md:left-0 md:h-0.5 md:w-full md:translate-x-0 ' +
  'lg:inset-y-0 lg:bottom-auto lg:left-[-1px] lg:h-full lg:w-0.5'

export default function AdminLayout() {
  const { pathname } = useLocation()
  const queryClient = useQueryClient()
  const { count, label, error } = usePendingCount()

  // 403: the Engine no longer sees an administrator. Read the account again; the guard does the rest.
  const refused = isApiError(error) && error.code === 'FORBIDDEN'
  useEffect(() => {
    if (refused) void queryClient.invalidateQueries({ queryKey: queryKeys.me.all, exact: true })
  }, [refused, queryClient])

  return (
    <div className="wrap grid grid-cols-[minmax(0,1fr)] pt-6 pb-16 md:pt-4 md:pb-20 lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-x-14 lg:pt-10">
      <nav
        aria-label="Administracija"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper pb-[env(safe-area-inset-bottom)] md:static md:mb-8 md:border-t-0 md:border-b md:pb-0 lg:sticky lg:top-[116px] lg:mb-0 lg:self-start lg:border-b-0 lg:border-l"
      >
        <ul className="grid grid-cols-4 md:flex md:gap-8 lg:flex-col lg:gap-0">
          {links.map(({ to, label: short, full, icon: Icon }) => {
            const current = pathname === to
            const pending = to === paths.adminRoleRequests && count > 0
            return (
              <li key={to}>
                <Link to={to} aria-current={current ? 'page' : undefined} className={linkClass}>
                  <Icon aria-hidden className="size-5 md:size-4" />
                  <span>
                    <span className={full ? 'lg:hidden' : undefined}>{short}</span>
                    {full && <span className="hidden lg:inline">{full}</span>}
                  </span>
                  {pending && (
                    <span className="absolute top-1 left-[calc(50%+10px)] md:static">
                      <span
                        aria-hidden
                        className="tnum grid h-5 min-w-5 place-items-center rounded-pill bg-lime px-1 text-label font-bold text-forest ring-2 ring-paper"
                      >
                        {count > 99 ? '99+' : count}
                      </span>
                      <span className="sr-only">, {label}</span>
                    </span>
                  )}
                  {current && <span aria-hidden className={markClass} />}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
      <div className="min-w-0">
        <Outlet />
      </div>
    </div>
  )
}
