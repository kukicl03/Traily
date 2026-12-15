import type { User } from '../../types/api'

// Navigation data shared by the header, the phone tab bar and the footer. Only destinations that
// exist are listed: "Autori" returns with top authors (501 today), the personal diary with its page.
export const mainNav = [
  { href: '/staze', label: 'Staze' },
  { href: '/#popularne', label: 'Popularne' },
  { href: '/#prelasci', label: 'Prelasci' },
]

/** /staze and trail pages belong to "Staze"; publishing a trail does not. */
export const inTrails = (pathname: string) => /^\/staze(\/\d+)?\/?$/.test(pathname)

/** Opens the register with the cursor in the search field. */
export const searchHref = '/staze#pretraga'

/** What the chrome knows about the visitor (built in RootLayout from useAuth). */
export type Visitor =
  | { kind: 'pending' }
  | { kind: 'guest' }
  | {
      kind: 'member'
      user: User
      canPublish: boolean
      isAdmin: boolean
    }
