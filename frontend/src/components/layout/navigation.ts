import { Bell, Footprints, Heart, Mountain, PenLine, ShieldCheck, UserRound } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { paths } from '../../app/paths'
import { can } from '../../auth/permissions'
import type { User } from '../../types/api'

// Navigation data shared by the header, the phone tab bar and the footer. Only destinations that
// exist are listed: "Autori" returns with top authors (501 today).
const trailLinks = [
  { href: paths.trails, label: 'Staze' },
  { href: '/#popularne', label: 'Popularne' },
]

/** The last link leads to the user's own journal; a guest gets the section that introduces it. */
export const mainNav = (visitor: Visitor) => [
  ...trailLinks,
  visitor.kind === 'member' ? { href: paths.journal, label: 'Moji prelasci' } : { href: '/#prelasci', label: 'Prelasci' },
]

/** The main link of the page being read, if any. */
export const isCurrent = (href: string, pathname: string) =>
  href === paths.trails ? inTrails(pathname) : href === paths.journal && pathname === href

/** /staze and trail pages belong to "Staze"; publishing a trail does not. */
export const inTrails = (pathname: string) => /^\/staze(\/\d+)?\/?$/.test(pathname)

/** The administrator's pages have their own menu (AdminLayout). */
export const inAdmin = (pathname: string) => pathname === paths.admin || pathname.startsWith(`${paths.admin}/`)

/** Opens the register with the cursor in the search field. */
export const searchHref = '/staze#pretraga'

/** The signed-in user's own pages, for the account menu and the full-screen menu. */
export function accountLinks(user: User): { to: string; label: string; icon: LucideIcon }[] {
  return [
    { to: paths.profile, label: 'Moj profil', icon: UserRound },
    { to: paths.journal, label: 'Moji prelasci', icon: Footprints },
    { to: paths.favorites, label: 'Omiljene staze', icon: Heart },
    { to: paths.followed, label: 'Praćene staze', icon: Bell },
    ...(can.createTrail(user) ? [{ to: paths.myTrails, label: 'Moje staze', icon: Mountain }] : []),
    ...(can.requestAuthorRole(user) ? [{ to: paths.becomeAuthor, label: 'Postani autor', icon: PenLine }] : []),
    ...(can.accessAdmin(user) ? [{ to: paths.admin, label: 'Administracija', icon: ShieldCheck }] : []),
  ]
}

/** What the chrome knows about the visitor (built in RootLayout from useAuth). */
export type Visitor =
  | { kind: 'pending' }
  | { kind: 'guest' }
  | {
      kind: 'member'
      user: User
      canPublish: boolean
    }
