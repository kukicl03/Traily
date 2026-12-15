import { Link } from 'react-router'
import { paths } from '../../app/paths'
import { Logo } from '../ui/Logo'
import { DemoDataNote } from './DemoDataNote'
import type { Visitor } from './navigation'

interface Credit {
  title: string
  author: string
  url: string
}

const explore = {
  title: 'Istraži',
  links: [
    { href: paths.trails, label: 'Sve staze' },
    { href: '/#popularne', label: 'Popularne staze' },
  ],
}

const guestColumns = [
  explore,
  { title: 'Za planinare', links: [{ href: '/#prelasci', label: 'Beleženje prelaska' }] },
  {
    title: 'Nalog',
    links: [
      { href: paths.login, label: 'Prijava' },
      { href: paths.register, label: 'Registracija' },
    ],
  },
]

const memberColumns = [
  explore,
  {
    title: 'Za planinare',
    links: [
      { href: paths.journal, label: 'Moji prelasci' },
      { href: paths.favorites, label: 'Omiljene staze' },
      { href: paths.followed, label: 'Praćene staze' },
    ],
  },
  {
    title: 'Nalog',
    links: [
      { href: paths.profile, label: 'Moj profil' },
      { href: paths.notifications, label: 'Obaveštenja' },
    ],
  },
]

const footerLink =
  'inline-flex min-h-11 items-center text-paper underline decoration-transparent underline-offset-4 transition-colors hover:decoration-current'

export function SiteFooter({ credits, visitor }: { credits: Credit[]; visitor: Visitor }) {
  return (
    <footer className="bg-ink pb-20 text-paper md:pb-0">
      <div className="wrap grid grid-cols-2 gap-x-6 gap-y-10 py-14 md:grid-cols-[1.4fr_repeat(3,1fr)] md:py-16">
        <div className="col-span-2 max-w-sm md:col-span-1">
          <p>
            <Logo tone="paper" />
          </p>
          <p className="mt-5 text-paper/75">
            Staze srpskih planina, dnevnik prelazaka i prognoza za najvišu tačku svake staze.
          </p>
        </div>
        {(visitor.kind === 'member' ? memberColumns : guestColumns).map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h2 className="text-caption font-bold text-lime">{col.title}</h2>
            <ul className="mt-3 flex flex-col">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link to={l.href} className={footerLink}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-paper/15">
        <div className="wrap flex flex-col gap-3 py-6 text-caption text-paper/60 md:flex-row md:items-start md:justify-between md:gap-10">
          <p>Distribuirani računarski sistemi 2026/2027.</p>
          <p className="md:max-w-[60%] md:text-right">
            Fotografije: Wikimedia Commons, CC BY-SA 4.0:{' '}
            {credits.map((c, i) => (
              <span key={c.url}>
                <a href={c.url} className="underline underline-offset-2 hover:text-paper" rel="noopener noreferrer" target="_blank">
                  {c.title}
                </a>{' '}
                ({c.author}){i < credits.length - 1 ? ', ' : '.'}
              </span>
            ))}
          </p>
        </div>
      </div>
      {import.meta.env.DEV && <DemoDataNote />}
    </footer>
  )
}
