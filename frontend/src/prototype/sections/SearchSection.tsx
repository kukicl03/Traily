import { useEffect, useMemo, useRef, useState } from 'react'
import { SlidersHorizontal, X } from 'lucide-react'
import type { Difficulty, TrailSort, TrailType } from '../../types/api'
import { difficultyLabel, trailTypeLabel } from '../../i18n/labels'
import { mountainRanges, trails } from '../mockData'
import { TrailRow } from '../../components/trail/TrailCard'
import { Button } from '../../components/ui/Button'
import { ChoiceGroup, SelectField, TextField } from '../../components/ui/Field'
import { plural } from '../../lib/format'
import { emptyFilters } from '../filters'
import type { Filters } from '../filters'

function FilterFields({
  filters,
  onChange,
  layout = 'stack',
}: {
  filters: Filters
  onChange: (f: Filters) => void
  layout?: 'stack' | 'bar'
}) {
  const set = <K extends keyof Filters>(key: K, value: Filters[K]) => onChange({ ...filters, [key]: value })
  return (
    <div
      className={
        layout === 'bar'
          ? 'grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-5'
          : 'flex flex-col gap-6'
      }
    >
      <TextField
        label="Naziv staze"
        type="search"
        name="search"
        autoComplete="off"
        value={filters.search}
        placeholder="Midžor, Trem…"
        onChange={(e) => set('search', e.target.value)}
      />
      <SelectField
        label="Planinski masiv"
        value={filters.mountain_range_id}
        onChange={(e) => set('mountain_range_id', e.target.value)}
        options={[{ value: '', label: 'Svi masivi' }, ...mountainRanges.map((r) => ({ value: String(r.id), label: r.name }))]}
      />
      <ChoiceGroup<'' | Difficulty>
        legend="Težina"
        name="tezina"
        value={filters.difficulty}
        onChange={(v) => set('difficulty', v)}
        options={[
          { value: '', label: 'Sve' },
          ...(['easy', 'medium', 'hard'] as const).map((d) => ({ value: d, label: difficultyLabel[d] })),
        ]}
      />
      <SelectField
        label="Tip staze"
        value={filters.trail_type}
        onChange={(e) => set('trail_type', e.target.value as Filters['trail_type'])}
        options={[
          { value: '', label: 'Svi tipovi' },
          ...(Object.keys(trailTypeLabel) as TrailType[]).map((t) => ({ value: t, label: trailTypeLabel[t] })),
        ]}
      />
    </div>
  )
}

function activeCount(f: Filters) {
  return [f.search, f.mountain_range_id, f.difficulty, f.trail_type].filter(Boolean).length
}

function RowSkeleton() {
  return (
    <div aria-hidden className="grid animate-pulse grid-cols-[96px_1fr] gap-4 py-4 md:grid-cols-[128px_1fr] md:gap-6">
      <div className="aspect-[4/3] rounded-tag bg-paper" />
      <div className="flex flex-col gap-3 py-1">
        <div className="h-3 w-1/3 rounded-tag bg-paper" />
        <div className="h-5 w-3/4 rounded-tag bg-paper" />
        <div className="h-3 w-1/2 rounded-tag bg-paper" />
      </div>
    </div>
  )
}

export function SearchSection({ filters, onChange }: { filters: Filters; onChange: (f: Filters) => void }) {
  const [sheetOpen, setSheetOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const sheetRef = useRef<HTMLDivElement>(null)
  const openButton = useRef<HTMLButtonElement>(null)

  // Prototype only: a short loading state on every change, as a real request would have.
  const filterKey = JSON.stringify(filters)
  const firstRun = useRef(true)
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false
      return
    }
    setLoading(true)
    const t = setTimeout(() => setLoading(false), 350)
    return () => clearTimeout(t)
  }, [filterKey])

  useEffect(() => {
    if (!sheetOpen) return
    sheetRef.current?.querySelector<HTMLElement>('input, select, button')?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSheetOpen(false)
        openButton.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sheetOpen])

  const results = useMemo(() => {
    const q = filters.search.trim().toLocaleLowerCase('sr')
    const list = trails.filter(
      (t) =>
        (!q || `${t.name} ${t.mountain_range.name}`.toLocaleLowerCase('sr').includes(q)) &&
        (!filters.mountain_range_id || String(t.mountain_range.id) === filters.mountain_range_id) &&
        (!filters.difficulty || t.difficulty === filters.difficulty) &&
        (!filters.trail_type || t.trail_type === filters.trail_type),
    )
    const by: Record<TrailSort, (a: (typeof list)[number], b: (typeof list)[number]) => number> = {
      newest: (a, b) => b.id - a.id,
      rating: (a, b) => (b.average_rating ?? 0) - (a.average_rating ?? 0),
      favorites: (a, b) => b.favorites_count - a.favorites_count,
    }
    return [...list].sort(by[filters.sort])
  }, [filters])

  const count = activeCount(filters)

  return (
    <section id="pretraga" aria-labelledby="pretraga-naslov" className="scroll-mt-20 bg-stone py-14 md:py-20">
      <span id="staze" className="sr-only" />
      <div className="wrap">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:gap-10">
          <h2 id="pretraga-naslov" className="display text-[40px] leading-[1.02] text-forest md:text-h2">
            Registar staza
          </h2>
          <p className="max-w-[380px] text-ink-muted md:text-right">
            Suzite izbor po masivu, težini i tipu. Brojke u kolonama se porede jedna ispod druge.
          </p>
        </div>

        <div aria-label="Filteri" role="group" className="mt-10 hidden border-y border-forest/20 py-6 lg:block">
          <FilterFields filters={filters} onChange={onChange} layout="bar" />
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 lg:mt-6">
          <div className="flex items-center gap-4">
            <p className="tnum font-bold text-forest" role="status" aria-live="polite">
              {loading ? 'Tražimo staze…' : `${results.length} ${plural(results.length, 'staza', 'staze', 'staza')}`}
            </p>
            {count > 0 && (
              <Button variant="tertiary" className="hidden lg:inline-flex" onClick={() => onChange({ ...emptyFilters, sort: filters.sort })}>
                Poništi filtere
              </Button>
            )}
          </div>
          <div className="flex w-full items-center gap-2 md:w-auto">
            <Button
              ref={openButton}
              variant="secondary"
              className="lg:hidden"
              icon={<SlidersHorizontal aria-hidden className="size-4" />}
              aria-haspopup="dialog"
              onClick={() => setSheetOpen(true)}
            >
              Filteri{count > 0 && <span className="tnum">({count})</span>}
            </Button>
            <div className="min-w-0 flex-1 md:w-[220px] md:flex-none">
              <SelectField
                label="Redosled"
                hideLabel
                value={filters.sort}
                onChange={(e) => onChange({ ...filters, sort: e.target.value as TrailSort })}
                options={[
                  { value: 'rating', label: 'Najbolje ocenjene' },
                  { value: 'favorites', label: 'Najviše omiljenih' },
                  { value: 'newest', label: 'Najnovije' },
                ]}
              />
            </div>
          </div>
        </div>

        <div className="mt-4 border-t border-forest/20" aria-busy={loading}>
          {loading ? (
            <div className="flex flex-col divide-y divide-line">
              <RowSkeleton />
              <RowSkeleton />
              <RowSkeleton />
            </div>
          ) : results.length > 0 ? (
            <ul className="flex flex-col divide-y divide-forest/15">
              {results.map((t) => (
                <li key={t.id}>
                  <TrailRow trail={t} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="py-14">
              <p className="display text-[28px] text-forest">Nema staza za izabrane filtere</p>
              <p className="mt-2 max-w-[460px] text-ink-muted">
                Probajte drugi masiv ili težinu, ili poništite filtere da vidite sve staze.
              </p>
              <Button variant="secondary" className="mt-6" onClick={() => onChange({ ...emptyFilters, sort: filters.sort })}>
                Poništi filtere
              </Button>
            </div>
          )}
        </div>
      </div>

      {sheetOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div aria-hidden className="absolute inset-0 bg-ink/40" onClick={() => setSheetOpen(false)} />
          <div
            ref={sheetRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="filteri-naslov"
            className="absolute inset-x-0 bottom-0 max-h-[85svh] overflow-y-auto overscroll-contain rounded-t-[20px] bg-paper px-4 pt-4 pb-[calc(16px+env(safe-area-inset-bottom))] shadow-float"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 id="filteri-naslov" className="display text-[28px] text-forest">
                Filteri
              </h3>
              <button
                type="button"
                className="grid size-11 place-items-center rounded-pill hover:bg-stone"
                aria-label="Zatvori filtere"
                onClick={() => {
                  setSheetOpen(false)
                  openButton.current?.focus()
                }}
              >
                <X aria-hidden className="size-5" />
              </button>
            </div>
            <FilterFields filters={filters} onChange={onChange} />
            <div className="mt-6 grid grid-cols-2 gap-3">
              <Button variant="secondary" onClick={() => onChange({ ...emptyFilters, sort: filters.sort })}>
                Poništi
              </Button>
              <Button variant="primary" onClick={() => setSheetOpen(false)}>
                Prikaži {results.length} {plural(results.length, 'stazu', 'staze', 'staza')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
