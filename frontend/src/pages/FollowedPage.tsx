// `/pracene` (RequireAuth). The register of followed trails beside what following brings.
import { useQuery } from '@tanstack/react-query'
import { CloudLightning, Footprints } from 'lucide-react'
import { Link } from 'react-router'
import { followedQuery } from '../api/savedTrails'
import { paths } from '../app/paths'
import { EmptyState } from '../components/feedback/EmptyState'
import { TrailRow } from '../components/trail/TrailCard'
import { ButtonLinkTo } from '../components/ui/Button'
import { SavedList } from '../features/saved/SavedList'

const brings = [
  { icon: Footprints, term: 'Novi prelasci', text: 'Kada neko zabeleži prelazak staze koju pratite.' },
  { icon: CloudLightning, term: 'Nevreme na vrhu', text: 'Kada prognoza za vrh najavi grmljavinu, jak vetar ili obilne padavine.' },
]

export default function FollowedPage() {
  const query = useQuery(followedQuery)
  return (
    <div className="wrap pt-8 pb-16 md:pt-14 md:pb-24">
      <title>Praćene staze – Traily</title>
      <h1 className="display text-h2-sm leading-[0.98] text-forest md:text-[64px]">Praćene staze</h1>
      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-10 md:mt-12 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-16">
        {/* The list comes first on phones; from 1024 px the explanation stands to its left. */}
        <div className="min-w-0 lg:col-start-2">
          <SavedList
            kind="follow"
            query={query}
            label="Praćene staze"
            removeLabel="Prekini praćenje"
            removedText="više nije među praćenim."
            failedText="Praćenje nije izmenjeno."
            empty={
              <EmptyState
                title="Ne pratite nijednu stazu"
                action={
                  <ButtonLinkTo to={paths.trails} variant="primary">
                    Otvori registar staza
                  </ButtonLinkTo>
                }
              >
                Na strani staze izaberite „Prati stazu“ ako želite da znate šta se na njoj dešava.
              </EmptyState>
            }
          >
            {(trails, removeButton) => (
              <ul className="divide-y divide-line">
                {trails.map((t) => (
                  <li key={t.id}>
                    <TrailRow trail={t} action={removeButton(t)} />
                  </li>
                ))}
              </ul>
            )}
          </SavedList>
        </div>
        <aside aria-labelledby="pracenje-naslov" className="self-start border-t-2 border-forest pt-5 lg:sticky lg:top-28 lg:col-start-1 lg:row-start-1">
          <h2 id="pracenje-naslov" className="display text-h3 text-forest">
            Šta donosi praćenje
          </h2>
          <dl className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-1">
            {brings.map(({ icon: Icon, term, text }) => (
              <div key={term} className="grid grid-cols-[20px_minmax(0,1fr)] gap-x-3">
                <dt className="contents font-bold text-ink">
                  <Icon aria-hidden className="mt-0.5 size-5 text-sky" />
                  {term}
                </dt>
                <dd className="col-start-2 text-small text-ink-muted">{text}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-5 border-t border-line pt-4 text-small text-ink-muted">
            Stižu uz zvonce u zaglavlju i na stranu{' '}
            <Link to={paths.notifications} className="font-semibold text-forest underline underline-offset-4 hover:decoration-2">
              Obaveštenja
            </Link>
            . Staze samo za kasnije čuvajte u{' '}
            <Link to={paths.favorites} className="font-semibold text-forest underline underline-offset-4 hover:decoration-2">
              omiljenim
            </Link>
            .
          </p>
        </aside>
      </div>
    </div>
  )
}
