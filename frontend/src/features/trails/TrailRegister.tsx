// "Registar staza": filters, count, order and the list of trails. One component, two modes:
// - `preview` (home page): the first few rows and a link that opens /staze with the same filters;
// - `full` (/staze): also length / ascent / duration limits, active filters and pages.
// The owner keeps the filters (component state on the home page, the URL on /staze).
import { useId, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ChevronDown, SlidersHorizontal, X } from 'lucide-react'
import { paths } from '../../app/paths'
import type { TrailSort } from '../../types/api'
import { formatInt, plural } from '../../lib/format'
import { EmptyState } from '../../components/feedback/EmptyState'
import { ErrorState } from '../../components/feedback/ErrorState'
import { TrailRowsSkeleton } from '../../components/feedback/Skeleton'
import { TrailRow } from '../../components/trail/TrailCard'
import { Button, ButtonLinkTo } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { SelectField } from '../../components/ui/Field'
import { Pagination } from '../../components/ui/Pagination'
import { ChoiceFields, RangeFields, SearchField } from './TrailFilterFields'
import { activeFilters, emptyFilters, hasRanges, sortOptions, trailsUrl } from './filters'
import type { TrailFilters } from './filters'
import { mountainRangesQuery, PER_PAGE, useTrailSearch } from './queries'

const PREVIEW_ROWS = 6

interface TrailRegisterProps {
  mode: 'preview' | 'full'
  filters: TrailFilters
  onChange: (patch: Partial<TrailFilters>) => void
  page?: number
  onPageChange?: (page: number) => void
}

const countLabel = (n: number) => `${formatInt(n)} ${plural(n, 'staza', 'staze', 'staza')}`

export function TrailRegister({ mode, filters, onChange, page = 1, onPageChange }: TrailRegisterProps) {
  const full = mode === 'full'
  const ranged = hasRanges(filters)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [rangesOpen, setRangesOpen] = useState(ranged)
  const rangesId = useId()
  const listTop = useRef<HTMLDivElement>(null)
  const search = useTrailSearch(filters, page, full ? PER_PAGE : PREVIEW_ROWS)
  const ranges = useQuery(mountainRangesQuery)

  const active = activeFilters(filters, (id) => ranges.data?.find((r) => String(r.id) === id)?.name)
  const clearAll = () => onChange({ ...emptyFilters, sort: filters.sort })
  const { result, tooMany } = search
  const busy = search.isPending || search.isUpdating
  const status = busy ? 'Tražimo staze…' : result ? countLabel(result.total) : ''

  const changePage = (next: number) => {
    onPageChange?.(next)
    listTop.current?.focus({ preventScroll: true })
    listTop.current?.scrollIntoView({ block: 'start' })
  }

  return (
    <>
      <div
        aria-label="Filteri"
        role="group"
        className={`mt-8 lg:mt-10 lg:border-b lg:border-forest/20 lg:pb-6 ${full ? '' : 'hidden lg:block lg:border-t lg:pt-6'}`}
      >
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto_minmax(0,1fr)]">
          <SearchField filters={filters} onChange={onChange} />
          <div className="hidden lg:contents">
            <ChoiceFields filters={filters} onChange={onChange} />
          </div>
        </div>
        {full && (
          <div className="hidden lg:block">
            <button
              type="button"
              aria-expanded={rangesOpen}
              aria-controls={rangesId}
              onClick={() => setRangesOpen((open) => !open)}
              className="mt-3 -mb-2 inline-flex min-h-11 items-center gap-2 text-small font-semibold text-forest underline decoration-transparent underline-offset-4 transition-colors hover:decoration-current"
            >
              Dužina, uspon i trajanje
              <ChevronDown aria-hidden className={`size-4 transition-transform ${rangesOpen ? 'rotate-180' : ''}`} />
            </button>
            <div id={rangesId} hidden={!rangesOpen} className="pt-4">
              {rangesOpen && (
                <div className="grid grid-cols-3 gap-8">
                  <RangeFields filters={filters} onChange={onChange} />
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <div
        ref={listTop}
        tabIndex={-1}
        aria-label="Rezultati pretrage"
        role="group"
        className="mt-5 flex flex-wrap items-center justify-between gap-3 focus:outline-none lg:mt-6"
      >
        <div className="flex items-center gap-4">
          {full && <h2 className="sr-only">Pronađene staze</h2>}
          <p className="tnum font-bold text-forest" role="status">
            {status}
          </p>
          {!full && active.length > 0 && (
            <Button variant="tertiary" className="hidden lg:inline-flex" onClick={clearAll}>
              Poništi filtere
            </Button>
          )}
        </div>
        <div className="flex w-full items-center gap-2 md:w-auto">
          <Button
            variant="secondary"
            className="lg:hidden"
            icon={<SlidersHorizontal aria-hidden className="size-4" />}
            aria-haspopup="dialog"
            onClick={() => setSheetOpen(true)}
          >
            Filteri{active.length > 0 && <span className="tnum">({active.length})</span>}
          </Button>
          <div className="min-w-0 flex-1 md:w-[220px] md:flex-none">
            <SelectField
              label="Redosled"
              hideLabel
              name="sort"
              value={filters.sort}
              onChange={(e) => onChange({ sort: e.target.value as TrailSort })}
              options={sortOptions}
            />
          </div>
        </div>
      </div>

      {full && active.length > 0 && (
        <ul aria-label="Aktivni filteri" className="mt-4 flex flex-wrap items-center gap-2">
          {active.map((f) => (
            <li key={f.id} className="max-w-full">
              <button
                type="button"
                onClick={() => onChange(f.clear)}
                className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-pill bg-forest px-4 text-small font-semibold text-paper transition-colors hover:bg-forest-deep"
              >
                <span className="truncate">{f.label}</span>
                <X aria-hidden className="size-4 shrink-0" />
                <span className="sr-only">, ukloni filter</span>
              </button>
            </li>
          ))}
          <li>
            <Button variant="tertiary" onClick={clearAll}>
              Poništi filtere
            </Button>
          </li>
        </ul>
      )}

      <div className="mt-4 border-t border-forest/20" aria-busy={busy}>
        {search.isPending ? (
          <TrailRowsSkeleton on="stone" rows={3} />
        ) : search.error ? (
          <div className="py-10 *:border-t-0 *:pt-0">
            <ErrorState
              error={search.error}
              title="Staze nisu učitane"
              feature="Pretraga staza"
              headingLevel={full ? 2 : 3}
              onRetry={search.refetch}
            />
          </div>
        ) : tooMany !== undefined ? (
          <div className="py-10 *:border-t-0 *:pt-0">
            <EmptyState title="Suzite izbor" headingLevel={full ? 2 : 3}>
              Ostalim filterima odgovara {countLabel(tooMany)}, previše da bismo pouzdano uporedili dužinu, uspon i
              trajanje. Dodajte masiv, težinu ili tip.
            </EmptyState>
          </div>
        ) : !result || result.items.length === 0 ? (
          <div className="py-10 *:border-t-0 *:pt-0">
            {result && result.total > 0 ? (
              <EmptyState
                title="Ova strana ne postoji"
                headingLevel={full ? 2 : 3}
                action={<Button onClick={() => changePage(1)}>Prikaži prvu stranu</Button>}
              >
                Registar za ovaj izbor ima manje strana.
              </EmptyState>
            ) : active.length > 0 ? (
              <EmptyState
                title="Nema staza za izabrane filtere"
                headingLevel={full ? 2 : 3}
                action={<Button onClick={clearAll}>Poništi filtere</Button>}
              >
                Probajte drugi masiv ili težinu, ili poništite filtere da vidite sve staze.
              </EmptyState>
            ) : (
              <EmptyState title="Još nema objavljenih staza" headingLevel={full ? 2 : 3}>
                Prva staza će se pojaviti ovde čim je neki autor objavi.
              </EmptyState>
            )}
          </div>
        ) : (
          <>
            <ul
              className={`flex flex-col divide-y divide-forest/15 transition-opacity ${search.isUpdating ? 'opacity-60' : ''}`}
            >
              {result.items.map((t) => (
                <li key={t.id}>
                  <TrailRow trail={t} />
                </li>
              ))}
            </ul>
            {full ? (
              <Pagination
                page={result.page}
                perPage={result.perPage}
                total={result.total}
                onPageChange={changePage}
                label="Strane registra staza"
              />
            ) : (
              <div className="border-t border-forest/15 pt-6">
                <ButtonLinkTo to={trailsUrl(paths.trails, filters)} variant="secondary">
                  {result.total > result.items.length
                    ? `Prikaži sve (${formatInt(result.total)})`
                    : 'Otvori registar staza'}
                </ButtonLinkTo>
              </div>
            )}
          </>
        )}
      </div>

      <Dialog open={sheetOpen} onClose={() => setSheetOpen(false)} title="Filteri" placement="sheet">
        {sheetOpen && (
          <>
            <div className="flex flex-col gap-6">
              {!full && <SearchField filters={filters} onChange={onChange} />}
              <ChoiceFields filters={filters} onChange={onChange} />
              {full && <RangeFields filters={filters} onChange={onChange} />}
            </div>
            <div className="sticky bottom-0 -mx-4 grid grid-cols-2 gap-3 border-t border-line bg-paper px-4 py-3 md:-mx-6 md:px-6">
              <Button variant="secondary" onClick={clearAll} disabled={active.length === 0}>
                Poništi
              </Button>
              <Button variant="primary" onClick={() => setSheetOpen(false)}>
                {busy || !result
                  ? 'Prikaži'
                  : `Prikaži ${formatInt(result.total)} ${plural(result.total, 'stazu', 'staze', 'staza')}`}
              </Button>
            </div>
          </>
        )}
      </Dialog>
    </>
  )
}
