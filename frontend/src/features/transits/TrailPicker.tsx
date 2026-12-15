// First step in the journal: which trail was crossed. Same search as the register (GET /trails).
import { useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ChevronRight } from 'lucide-react'
import { ErrorState } from '../../components/feedback/ErrorState'
import { LoadingRegion, Skeleton } from '../../components/feedback/Skeleton'
import { formatDuration, formatKm } from '../../lib/format'
import type { TrailListItem } from '../../types/api'
import { emptyFilters } from '../trails/filters'
import { trailListQuery } from '../trails/queries'
import { SearchField } from '../trails/TrailFilterFields'

const SHOWN = 6

export function TrailPicker({ onPick }: { onPick: (trail: TrailListItem) => void }) {
  const [search, setSearch] = useState('')
  const query = useQuery({
    ...trailListQuery({ search: search || undefined, sort: 'newest', per_page: SHOWN }),
    placeholderData: keepPreviousData,
  })
  const more = query.data ? query.data.total - query.data.items.length : 0

  return (
    <div>
      <SearchField filters={{ ...emptyFilters, search }} onChange={(patch) => setSearch(patch.search ?? '')} />
      <div className="mt-5" aria-busy={query.isPlaceholderData}>
        {query.isPending ? (
          <LoadingRegion label="Tražimo staze…" className="flex flex-col gap-3">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </LoadingRegion>
        ) : query.isError ? (
          <ErrorState error={query.error} onRetry={() => void query.refetch()} title="Staze nisu učitane" headingLevel={3} />
        ) : (
          <>
            <ul aria-label="Staze" className="divide-y divide-line border-y border-line empty:hidden">
              {query.data.items.map((t) => (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => onPick(t)}
                    className="group flex w-full items-center gap-4 py-3 text-left transition-colors hover:bg-stone/60"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold wrap-break-word text-forest">{t.name}</span>
                      <span className="tnum block text-caption text-ink-muted">
                        {t.mountain_range.name}, {formatKm(t.length_km)} km, {formatDuration(t.estimated_duration_min)}
                      </span>
                    </span>
                    <ChevronRight aria-hidden className="size-5 shrink-0 text-moss" />
                  </button>
                </li>
              ))}
            </ul>
            <p role="status" className="mt-3 text-small text-ink-muted">
              {query.data.total === 0
                ? search
                  ? `Nema staze koja u nazivu sadrži „${search}“.`
                  : 'U registru još nema staza.'
                : more > 0 && 'Prikazane su najnovije. Upišite deo naziva da nađete svoju.'}
            </p>
          </>
        )}
      </div>
    </div>
  )
}
