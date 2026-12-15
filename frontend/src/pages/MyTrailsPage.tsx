// `/moje-staze` (RequireRole author): GET /trails?author_id=<me>, with the Engine's own search,
// order and paging. The list has no dates (TrailListItem, API.md §2), so none are shown.
import { useRef, useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { paths } from '../app/paths'
import { useAuth } from '../auth/useAuth'
import { EmptyState } from '../components/feedback/EmptyState'
import { QueryState } from '../components/feedback/QueryState'
import { TrailRowsSkeleton } from '../components/feedback/Skeleton'
import { SuccessStatus } from '../components/feedback/SuccessStatus'
import { DifficultyShape } from '../components/trail/Difficulty'
import { RatingInline, TrailMedia } from '../components/trail/TrailCard'
import { Button, ButtonLinkTo } from '../components/ui/Button'
import { SelectField } from '../components/ui/Field'
import { Pagination } from '../components/ui/Pagination'
import { DeleteTrailDialog } from '../features/trails/DeleteTrailDialog'
import { emptyFilters, parseFilters, parsePage, sortOptions } from '../features/trails/filters'
import { trailListQuery } from '../features/trails/queries'
import { SearchField } from '../features/trails/TrailFilterFields'
import { difficultyLabel, trailTypeLabel } from '../i18n/labels'
import { formatInt, formatKm, plural } from '../lib/format'
import { useNotice } from '../lib/useNotice'
import type { TrailListItem, TrailSort } from '../types/api'

const PER_PAGE = 10

const rowAction =
  'inline-flex min-h-11 items-center gap-2 rounded-pill px-4 text-small font-semibold text-forest transition-colors hover:bg-stone'

function OwnTrailRow({ trail, onDelete }: { trail: TrailListItem; onDelete: () => void }) {
  return (
    <li className="grid grid-cols-[96px_minmax(0,1fr)] items-center gap-x-4 gap-y-1 py-4 md:grid-cols-[112px_minmax(0,1fr)_auto] md:gap-x-6">
      <TrailMedia trail={trail} className="aspect-[4/3]" />
      <div className="min-w-0">
        <p className="text-caption font-semibold text-ink-muted">
          {trail.mountain_range.name}, {trailTypeLabel[trail.trail_type].toLowerCase()}
        </p>
        <h2 className="display mt-0.5 text-[21px] leading-[1.15] wrap-break-word text-forest md:text-[24px]">
          <Link to={paths.trail(trail.id)} className="underline decoration-transparent decoration-1 underline-offset-[5px] hover:decoration-forest">
            {trail.name}
          </Link>
        </h2>
        <div className="tnum mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-caption">
          <span className="inline-flex items-center gap-1.5 font-bold text-forest">
            <DifficultyShape value={trail.difficulty} />
            <span className="sr-only">Težina: </span>
            {difficultyLabel[trail.difficulty]}
          </span>
          <span className="font-bold text-ink">{formatKm(trail.length_km)} km</span>
          {trail.average_rating === null && <span className="text-ink-muted">Bez ocena</span>}
          {/* A row of its own on phones: beside a longer distance it would not fit anyway. */}
          <div className="max-md:w-full">
            <RatingInline trail={trail} />
          </div>
        </div>
      </div>
      <div className="col-start-2 -ml-4 flex md:col-start-3 md:ml-0">
        <Link to={paths.trailEdit(trail.id)} className={rowAction} aria-label={`Izmeni stazu ${trail.name}`}>
          <Pencil aria-hidden className="size-4" />
          Izmeni
        </Link>
        <button type="button" className={rowAction} onClick={onDelete} aria-label={`Obriši stazu ${trail.name}`}>
          <Trash2 aria-hidden className="size-4" />
          Obriši
        </button>
      </div>
    </li>
  )
}

export default function MyTrailsPage() {
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const top = useRef<HTMLDivElement>(null)
  const handedOver = useNotice()
  const [notice, setNotice] = useState(handedOver)
  const [deleting, setDeleting] = useState<TrailListItem | null>(null)

  const { search } = parseFilters(params)
  // The register starts with the best rated; here the newest trail is the one just worked on.
  const sort: TrailSort = sortOptions.find((o) => o.value === params.get('sort'))?.value ?? 'newest'
  const page = parsePage(params)

  const change = (next: { search?: string; sort?: TrailSort; page?: number }) => {
    const to = { search, sort, page: 1, ...next }
    const out = new URLSearchParams()
    if (to.search) out.set('q', to.search)
    if (to.sort !== 'newest') out.set('sort', to.sort)
    if (to.page > 1) out.set('strana', String(to.page))
    setParams(out, { preventScrollReset: true, replace: next.page === undefined })
  }

  const query = useQuery({
    ...trailListQuery({ author_id: user?.id, search: search || undefined, sort, page, per_page: PER_PAGE }),
    enabled: !!user,
    placeholderData: keepPreviousData,
  })

  const publish = (
    <ButtonLinkTo to={paths.trailNew} variant="primary" icon={<Plus aria-hidden className="size-4" />}>
      Objavi stazu
    </ButtonLinkTo>
  )
  const total = query.data?.total ?? 0
  /** The author has no trails at all, as opposed to a search without a match. */
  const none = query.data !== undefined && total === 0 && search === ''

  return (
    <div className="wrap pt-8 pb-16 md:pt-14 md:pb-24">
      <title>Moje staze – Traily</title>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <h1 className="display text-h2-sm leading-[0.98] text-forest md:text-[64px]">Moje staze</h1>
        {/* From 768 the header already offers it. */}
        {!none && <div className="md:hidden">{publish}</div>}
      </div>
      <SuccessStatus className="mt-6">{notice}</SuccessStatus>

      {!none && (
        <div className="mt-8 grid gap-4 md:grid-cols-[minmax(0,1fr)_220px]">
          <SearchField filters={{ ...emptyFilters, search }} onChange={(patch) => change({ search: patch.search ?? '' })} />
          <SelectField
            label="Redosled"
            name="sort"
            value={sort}
            onChange={(e) => change({ sort: e.target.value as TrailSort })}
            options={sortOptions}
          />
        </div>
      )}

      <div ref={top} tabIndex={-1} role="group" aria-label="Objavljene staze" aria-busy={query.isPlaceholderData} className="mt-8 focus:outline-none">
        <QueryState
          query={query}
          feature="Moje staze"
          errorTitle="Staze nisu učitane"
          loading={<TrailRowsSkeleton rows={4} />}
          isEmpty={(data) => data.items.length === 0}
          empty={
            none ? (
              <EmptyState title="Objavite prvu stazu" action={publish}>
                Upišite dužinu, uspon i deonice staze koju dobro poznajete. Pojaviće se u registru čim je objavite.
              </EmptyState>
            ) : total > 0 ? (
              <EmptyState title="Ova strana ne postoji" action={<Button onClick={() => change({ page: 1 })}>Prikaži prvu stranu</Button>}>
                Imate manje staza nego što ova strana traži.
              </EmptyState>
            ) : (
              <EmptyState title="Nema takve staze" action={<Button onClick={() => change({ search: '' })}>Poništi pretragu</Button>}>
                Nijedna vaša staza u nazivu nema „{search}“.
              </EmptyState>
            )
          }
        >
          {(data) => (
            <>
              <p className="tnum border-b border-line pb-3 font-bold text-forest" role="status">
                {formatInt(data.total)} {plural(data.total, 'staza', 'staze', 'staza')}
              </p>
              <ul className={`divide-y divide-line transition-opacity ${query.isPlaceholderData ? 'opacity-60' : ''}`}>
                {data.items.map((t) => (
                  <OwnTrailRow key={t.id} trail={t} onDelete={() => setDeleting(t)} />
                ))}
              </ul>
              <Pagination
                page={page}
                perPage={data.per_page}
                total={data.total}
                label="Strane mojih staza"
                onPageChange={(next) => {
                  change({ page: next })
                  top.current?.focus({ preventScroll: true })
                  top.current?.scrollIntoView({ block: 'start' })
                }}
              />
            </>
          )}
        </QueryState>
      </div>

      {deleting && (
        <DeleteTrailDialog
          key={deleting.id}
          trail={deleting}
          open
          onClose={() => setDeleting(null)}
          onDeleted={() => {
            setNotice(`Staza „${deleting.name}“ je obrisana.`)
            setDeleting(null)
            // The last row of the last page: show the page before it.
            if (query.data?.items.length === 1 && page > 1) change({ page: page - 1 })
            top.current?.focus({ preventScroll: true })
          }}
        />
      )}
    </div>
  )
}
