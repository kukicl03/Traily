// Loading placeholders shaped like the real content (DESIGN.md §11): Stone blocks with
// animate-pulse, hidden from assistive tech. The surrounding `LoadingRegion` carries
// `aria-busy` and the spoken status, so screen readers hear one sentence, not every block.
import type { ReactNode } from 'react'

interface SkeletonProps {
  className?: string
  /** Ground under the block: Stone blocks on Paper, Paper blocks on Stone and Forest. */
  on?: 'paper' | 'stone' | 'forest'
}

const blocks = { paper: 'bg-stone', stone: 'bg-paper', forest: 'bg-paper/15' }

export function Skeleton({ className = '', on = 'paper' }: SkeletonProps) {
  return <span aria-hidden className={`block animate-pulse rounded-tag ${blocks[on]} ${className}`} />
}

/** A few text lines; the last one is shorter, like a real paragraph. */
export function SkeletonText({ lines = 3, className = '' }: { lines?: number; className?: string }) {
  return (
    <span aria-hidden className={`flex flex-col gap-2 ${className}`}>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className={`h-3.5 ${i === lines - 1 ? 'w-3/5' : 'w-full'}`} />
      ))}
    </span>
  )
}

interface LoadingRegionProps {
  /** Spoken once, e.g. "Tražimo staze…". */
  label: string
  children: ReactNode
  className?: string
}

export function LoadingRegion({ label, children, className = '' }: LoadingRegionProps) {
  return (
    <div aria-busy="true" className={className}>
      <p role="status" className="sr-only">
        {label}
      </p>
      {children}
    </div>
  )
}

/** Register-list placeholder with the same grid as `TrailRow` (thumbnail, title block, stats). */
export function TrailRowsSkeleton({
  rows = 4,
  label = 'Tražimo staze…',
  on = 'paper',
}: {
  rows?: number
  label?: string
  on?: 'paper' | 'stone'
}) {
  return (
    <LoadingRegion label={label}>
      <ul className={on === 'stone' ? 'divide-y divide-forest/15' : 'divide-y divide-line border-y border-line'}>
        {Array.from({ length: rows }, (_, i) => (
          <li
            key={i}
            className="grid grid-cols-[96px_minmax(0,1fr)] gap-4 py-4 md:grid-cols-[128px_minmax(0,1fr)] md:gap-6 lg:grid-cols-[128px_minmax(0,1fr)_440px] lg:items-center"
          >
            <Skeleton on={on} className="aspect-[4/3] w-full" />
            <span className="flex flex-col gap-2.5">
              <Skeleton on={on} className="h-3 w-2/5" />
              <Skeleton on={on} className="h-5 w-4/5" />
              <Skeleton on={on} className="h-3 w-1/3" />
            </span>
            <Skeleton on={on} className="col-span-2 h-10 md:col-span-1 md:col-start-2 lg:col-start-3" />
          </li>
        ))}
      </ul>
    </LoadingRegion>
  )
}
