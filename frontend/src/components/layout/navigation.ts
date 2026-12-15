import type { User } from '../../types/api'

// Navigation data shared by the header, the phone tab bar and the footer.
// The main links still point at the home page sections (prototype composition) until phase 3
// gives them their own pages; they start with `/` so they also work from other routes.
export const mainNav = [
  { href: '/#staze', label: 'Staze' },
  { href: '/#popularne', label: 'Popularne' },
  { href: '/#autori', label: 'Autori' },
  { href: '/#prelasci', label: 'Moji prelasci' },
]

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
