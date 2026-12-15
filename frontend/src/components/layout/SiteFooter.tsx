import { Link } from 'react-router'
import { paths } from '../../app/paths'
import { Logo } from '../ui/Logo'

interface Credit {
  title: string
  author: string
  url: string
}

const columns = [
  {
    title: 'Istraži',
    links: [
      { href: '/#staze', label: 'Sve staze' },
      { href: '/#popularne', label: 'Popularne staze' },
    ],
  },
  {
    title: 'Za planinare',
    links: [
      { href: '/#prelasci', label: 'Dnevnik prelazaka' },
    ],
  },
  {
    title: 'Nalog',
    links: [
      { href: paths.login, label: 'Prijava' },
      { href: paths.register, label: 'Registracija' },
    ],
  },
]

const footerLink =
  'inline-flex min-h-11 items-center text-paper underline decoration-transparent underline-offset-4 transition-colors hover:decoration-current'

export function SiteFooter({ credits }: { credits: Credit[] }) {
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
        {columns.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h2 className="text-caption font-bold text-lime">{col.title}</h2>
            <ul className="mt-3 flex flex-col">
              {col.links.map((l) => (
                <li key={l.href}>
                  {l.href.startsWith('/#') ? (
                    <a href={l.href} className={footerLink}>
                      {l.label}
                    </a>
                  ) : (
                    <Link to={l.href} className={footerLink}>
                      {l.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-paper/15">
        <div className="wrap flex flex-col gap-3 py-6 text-caption text-paper/60 md:flex-row md:items-start md:justify-between md:gap-10">
          <p>Distribuirani računarski sistemi 2026/2027. Prototip: podaci na ovoj stranici su privremeni.</p>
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
    </footer>
  )
}
