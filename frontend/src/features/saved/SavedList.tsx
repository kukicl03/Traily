// What the favourites and the followed trails have in common: the whole list from the cache, pages
// of it on screen, and "Ukloni" with a way back. What each list means is said by its page.
import { useState } from 'react'
import type { ReactNode } from 'react'
import type { UseQueryResult } from '@tanstack/react-query'
import { Undo2, X } from 'lucide-react'
import { QueryState } from '../../components/feedback/QueryState'
import { TrailRowsSkeleton } from '../../components/feedback/Skeleton'
import { FormAlert } from '../../components/feedback/SuccessStatus'
import { Button } from '../../components/ui/Button'
import { Pagination } from '../../components/ui/Pagination'
import { errorMessage } from '../../i18n/errors'
import { formatInt, plural } from '../../lib/format'
import type { TrailListItem } from '../../types/api'
import { usePagedList } from '../trail/usePagedList'
import { useTrailToggle } from '../trails/mutations'
import type { TrailToggle } from '../trails/mutations'

const PER_PAGE = 12

interface SavedListProps {
  kind: TrailToggle
  query: UseQueryResult<TrailListItem[]>
  /** Names the list and its pages for screen readers. */
  label: string
  /** The visible word on each trail's button. */
  removeLabel: string
  /** "nije više u omiljenim": after the name of the trail. */
  removedText: string
  failedText: string
  empty: ReactNode
  children: (trails: TrailListItem[], removeButton: (trail: TrailListItem) => ReactNode, page: number) => ReactNode
}

export function SavedList({ kind, query, label, removeLabel, removedText, failedText, empty, children }: SavedListProps) {
  const { page: asked, changePage, top } = usePagedList()
  const toggle = useTrailToggle(kind)
  const [removed, setRemoved] = useState<TrailListItem | null>(null)
  const total = query.data?.length ?? 0
  // Removing the last trail of the last page leaves that page empty.
  const page = Math.min(asked, Math.max(1, Math.ceil(total / PER_PAGE)))

  const remove = (trail: TrailListItem) => {
    setRemoved(trail)
    toggle.mutate({ trail, on: false }, { onError: () => setRemoved(null) })
    top.current?.focus({ preventScroll: true }) // its button is gone
  }
  const putBack = () => {
    if (!removed) return
    toggle.mutate({ trail: removed, on: true })
    setRemoved(null)
    top.current?.focus({ preventScroll: true })
  }
  const removeButton = (trail: TrailListItem) => (
    <button
      type="button"
      aria-label={`${removeLabel}: ${trail.name}`}
      onClick={() => remove(trail)}
      className="-ml-3 inline-flex min-h-11 items-center gap-1.5 rounded-pill px-3 text-small font-semibold text-forest transition-colors hover:bg-stone"
    >
      <X aria-hidden className="size-4" />
      {removeLabel}
    </button>
  )

  return (
    <div ref={top} tabIndex={-1} role="group" aria-label={label} className="scroll-mt-28 focus:outline-none">
      <div role="status" className="empty:hidden">
        {removed && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-x-4 rounded-ui bg-success-bg px-4 py-1.5 text-small text-success">
            <p className="min-w-0 py-1 font-semibold wrap-break-word">
              „{removed.name}“ {removedText}
            </p>
            <Button variant="tertiary" icon={<Undo2 aria-hidden className="size-4" />} onClick={putBack}>
              Vrati
            </Button>
          </div>
        )}
      </div>
      <FormAlert className="mb-6">{toggle.error && `${failedText} ${errorMessage(toggle.error)}`}</FormAlert>
      <QueryState
        query={query}
        feature={label}
        errorTitle="Staze nisu učitane"
        loading={<TrailRowsSkeleton rows={4} label="Učitavamo staze…" />}
        isEmpty={(trails) => trails.length === 0}
        empty={empty}
      >
        {(trails) => (
          <>
            <h2 className="tnum border-b border-line pb-3 text-body font-bold text-forest">
              {formatInt(total)} {plural(total, 'staza', 'staze', 'staza')}
            </h2>
            {children(trails.slice((page - 1) * PER_PAGE, page * PER_PAGE), removeButton, page)}
            <Pagination page={page} perPage={PER_PAGE} total={total} onPageChange={changePage} label={`Strane: ${label}`} />
          </>
        )}
      </QueryState>
    </div>
  )
}
