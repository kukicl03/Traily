import type { ReactNode } from 'react'
import { StatePanel } from './StatePanel'

interface EmptyStateProps {
  /** Says what is missing: "Nema staza za ove filtere." */
  title: string
  /** One sentence on what to do next. */
  children?: ReactNode
  /** e.g. <Button>Poništi filtere</Button> */
  action?: ReactNode
  headingLevel?: 2 | 3
}

export function EmptyState(props: EmptyStateProps) {
  return <StatePanel {...props} />
}
