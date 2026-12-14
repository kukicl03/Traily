import { Bell, Map, Search, User } from 'lucide-react'

const items = [
  { href: '#staze', label: 'Staze', icon: Map },
  { href: '#pretraga', label: 'Pretraga', icon: Search },
  { href: '#obavestenja', label: 'Obaveštenja', icon: Bell },
  { href: '#profil', label: 'Profil', icon: User },
]

/** Bottom bar on phones and small tablets (DESIGN.md, Navigation). */
export function MobileTabBar({ unread }: { unread: number }) {
  return (
    <nav
      aria-label="Brza navigacija"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid grid-cols-4">
        {items.map(({ href, label, icon: Icon }, i) => (
          <li key={href}>
            <a
              href={href}
              aria-current={i === 0 ? 'page' : undefined}
              className="relative flex min-h-14 flex-col items-center justify-center gap-1 text-[12px] text-ink-muted font-semibold aria-[current=page]:font-bold aria-[current=page]:text-forest"
            >
              <span className="relative">
                <Icon aria-hidden className="size-5" />
                {href === '#obavestenja' && unread > 0 && (
                  <span aria-hidden className="absolute -top-0.5 -right-1 size-2.5 rounded-full bg-lime ring-2 ring-forest" />
                )}
              </span>
              {label}
              {href === '#obavestenja' && unread > 0 && <span className="sr-only">, {unread} nepročitana</span>}
              {i === 0 && <span aria-hidden className="absolute top-0 left-1/2 h-[3px] w-8 -translate-x-1/2 rounded-b-tag bg-forest" />}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
