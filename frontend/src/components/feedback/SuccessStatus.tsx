import { CircleCheck } from 'lucide-react'
import type { ReactNode } from 'react'

/**
 * Inline confirmation after an action (DESIGN.md §11). Word it with the action's own verb:
 * "Prelazak je sačuvan." The region is always mounted (announcements are more reliable) but
 * takes no space while empty; render it with `children = null` until there is something to say.
 */
export function SuccessStatus({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div role="status" className={`empty:hidden ${className}`}>
      {children && (
        <p className="flex items-start gap-2 rounded-ui bg-success-bg px-4 py-3 text-small font-semibold text-success">
          <CircleCheck aria-hidden className="mt-0.5 size-4 shrink-0" />
          {children}
        </p>
      )}
    </div>
  )
}

/** Form-level error (not tied to one field), e.g. 403 or a network failure on submit. */
export function FormAlert({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div role="alert" className={`empty:hidden ${className}`}>
      {children && (
        <p className="rounded-ui border border-danger/40 bg-white px-4 py-3 text-small font-semibold text-danger">
          {children}
        </p>
      )}
    </div>
  )
}
