// Shared frame for the empty / error / not-available states (DESIGN.md §11): left-aligned on
// Paper, a hairline above, a Fraunces headline, one sentence of direction and at most one
// action. No illustrations, no cards, no shadows.
import type { ReactNode } from 'react'

interface StatePanelProps {
  title: string
  children?: ReactNode
  action?: ReactNode
  icon?: ReactNode
  /** Heading level inside the page outline (pages own the single h1). */
  headingLevel?: 2 | 3
  role?: 'alert' | 'status'
  className?: string
}

export function StatePanel({ title, children, action, icon, headingLevel = 2, role, className = '' }: StatePanelProps) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3'
  return (
    <div role={role} className={`max-w-xl border-t border-line pt-6 ${className}`}>
      <div className="flex items-start gap-3">
        {icon && <span className="mt-1.5 shrink-0 text-forest">{icon}</span>}
        <div className="flex min-w-0 flex-col gap-2">
          <Heading className="display text-h3 text-forest">{title}</Heading>
          {children && <div className="text-body text-ink-muted">{children}</div>}
          {action && <div className="mt-3">{action}</div>}
        </div>
      </div>
    </div>
  )
}
