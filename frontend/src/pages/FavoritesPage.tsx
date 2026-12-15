// `/omiljene` (RequireAuth). Three or more trails: the newest one leads, two beside it, the rest
// as register rows (DESIGN.md §12).
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { favoritesQuery } from '../api/savedTrails'
import { paths } from '../app/paths'
import { EmptyState } from '../components/feedback/EmptyState'
import { TrailCard, TrailCardCompact, TrailRow } from '../components/trail/TrailCard'
import { ButtonLinkTo } from '../components/ui/Button'
import { SavedList } from '../features/saved/SavedList'

export default function FavoritesPage() {
  const query = useQuery(favoritesQuery)
  return (
    <div className="wrap pt-8 pb-16 md:pt-14 md:pb-24">
      <title>Omiljene staze – Traily</title>
      <h1 className="display text-h2-sm leading-[0.98] text-forest md:text-[64px]">Omiljene staze</h1>
      <p className="mt-4 max-w-[62ch] text-lead text-ink-muted">
        Staze koje ste sačuvali za sebe. Ako želite i obaveštenja sa staze, to je posebna lista:{' '}
        <Link to={paths.followed} className="font-semibold text-forest underline underline-offset-4 hover:decoration-2">
          praćene staze
        </Link>
        .
      </p>
      <div className="mt-10">
        <SavedList
          kind="favorite"
          query={query}
          label="Omiljene staze"
          removeLabel="Ukloni"
          removedText="više nije u omiljenim."
          failedText="Omiljene nisu izmenjene."
          empty={
            <EmptyState
              title="Još nemate omiljenih staza"
              action={
                <ButtonLinkTo to={paths.trails} variant="primary">
                  Otvori registar staza
                </ButtonLinkTo>
              }
            >
              Na strani staze izaberite „Dodaj u omiljene“ i ona će vas čekati ovde.
            </EmptyState>
          }
        >
          {(trails, removeButton, page) => {
            const lead = page === 1 && trails.length >= 3
            const rows = lead ? trails.slice(3) : trails
            return (
              <>
                {lead && (
                  <div className="grid grid-cols-[minmax(0,1fr)] gap-10 py-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-10">
                    <TrailCard trail={trails[0]} action={removeButton(trails[0])} />
                    <ul className="flex flex-col divide-y divide-line lg:border-l lg:border-line lg:pl-10">
                      {trails.slice(1, 3).map((t) => (
                        <li key={t.id} className="py-6 first:pt-0 last:pb-0">
                          <TrailCardCompact trail={t} action={removeButton(t)} />
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {rows.length > 0 && (
                  <ul className={`divide-y divide-line ${lead ? 'border-t border-line' : ''}`}>
                    {rows.map((t) => (
                      <li key={t.id}>
                        <TrailRow trail={t} action={removeButton(t)} />
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )
          }}
        </SavedList>
      </div>
    </div>
  )
}
