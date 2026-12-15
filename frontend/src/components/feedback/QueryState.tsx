// One place that turns a TanStack Query result into the four states of DESIGN.md §11 (+ 501).
// Views pass their skeleton, their empty test and their success render; nothing else repeats.
import type { ReactNode } from 'react'
import type { UseQueryResult } from '@tanstack/react-query'
import { ErrorState } from './ErrorState'

interface QueryStateProps<T> {
  query: Pick<UseQueryResult<T>, 'data' | 'error' | 'isPending' | 'isError' | 'refetch'>
  loading: ReactNode
  /** Rendered when `isEmpty(data)` is true. */
  empty?: ReactNode
  isEmpty?: (data: T) => boolean
  /** Names the feature in the 501 panel. */
  feature?: string
  errorTitle?: string
  headingLevel?: 2 | 3
  children: (data: T) => ReactNode
}

export function QueryState<T>({
  query,
  loading,
  empty,
  isEmpty,
  feature,
  errorTitle,
  headingLevel,
  children,
}: QueryStateProps<T>) {
  if (query.isPending) return <>{loading}</>
  // A failed refresh in the background does not take away what is already on the screen.
  if (query.isError && query.data === undefined)
    return (
      <ErrorState
        error={query.error}
        onRetry={() => void query.refetch()}
        feature={feature}
        title={errorTitle}
        headingLevel={headingLevel}
      />
    )
  const data = query.data as T
  if (empty && isEmpty?.(data)) return <>{empty}</>
  return <>{children(data)}</>
}
