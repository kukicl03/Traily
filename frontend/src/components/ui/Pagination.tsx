// Page navigation for paginated lists (API.md §1: page / per_page / total). Pages stay in the URL
// in the views that use it (phase 3), so this component only reports the requested page.
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { formatInt } from '../../lib/format'

interface PaginationProps {
  page: number
  perPage: number
  total: number
  onPageChange: (page: number) => void
  /** Names the list for screen readers, e.g. "Stranice registra staza". */
  label?: string
}

/** Current page, the first and last, and one neighbour on each side; gaps become "…". */
function pageItems(page: number, last: number): (number | 'gap')[] {
  const pages = new Set([1, last, page - 1, page, page + 1].filter((p) => p >= 1 && p <= last))
  const sorted = [...pages].toSorted((a, b) => a - b)
  const out: (number | 'gap')[] = []
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push('gap')
    out.push(p)
  })
  return out
}

const item =
  'tnum grid min-h-11 min-w-11 place-items-center rounded-pill px-3 text-small font-semibold transition-colors'

export function Pagination({ page, perPage, total, onPageChange, label = 'Stranice' }: PaginationProps) {
  const last = Math.max(1, Math.ceil(total / perPage))
  if (last <= 1) return null

  return (
    <nav aria-label={label} className="flex items-center justify-end gap-4 border-t border-line pt-4 md:justify-between">
      <p className="hidden text-caption text-ink-muted md:block">
        Strana {formatInt(page)} od {formatInt(last)}
      </p>
      <ul className="flex w-full items-center justify-between gap-1 md:w-auto md:justify-start">
        <li>
          <button
            type="button"
            className={`${item} text-forest hover:bg-forest/10 disabled:cursor-not-allowed disabled:opacity-40`}
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            aria-label="Prethodna strana"
          >
            <ChevronLeft aria-hidden className="size-4" />
          </button>
        </li>
        {/* Phones: arrows around "Strana X od Y"; numbered pages from 768 px. */}
        <li aria-hidden className="tnum text-small font-semibold text-ink md:hidden">
          Strana {formatInt(page)} od {formatInt(last)}
        </li>
        {pageItems(page, last).map((p, i) =>
          p === 'gap' ? (
            <li key={`gap-${i}`} aria-hidden className="hidden px-1 text-ink-muted md:block">
              …
            </li>
          ) : (
            <li key={p} className="hidden md:block">
              <button
                type="button"
                className={`${item} ${p === page ? 'bg-forest text-paper' : 'text-ink hover:bg-forest/10'}`}
                aria-current={p === page ? 'page' : undefined}
                aria-label={`Strana ${p}`}
                onClick={() => p !== page && onPageChange(p)}
              >
                {p}
              </button>
            </li>
          ),
        )}
        <li>
          <button
            type="button"
            className={`${item} text-forest hover:bg-forest/10 disabled:cursor-not-allowed disabled:opacity-40`}
            onClick={() => onPageChange(page + 1)}
            disabled={page >= last}
            aria-label="Sledeća strana"
          >
            <ChevronRight aria-hidden className="size-4" />
          </button>
        </li>
      </ul>
    </nav>
  )
}
