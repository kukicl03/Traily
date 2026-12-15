import type { ReactNode } from 'react'

interface PageMessageProps {
  /** Small figure above the title, e.g. "404". */
  kicker?: string
  title: string
  children: ReactNode
  action: ReactNode
  /** `alert` for failures, so the message is announced. */
  role?: 'alert'
}

/** Whole-page message (404, failed route, app crash): left-aligned on Paper, one h1, one action. */
export function PageMessage({ kicker, title, children, action, role }: PageMessageProps) {
  return (
    <section className="wrap py-20 md:py-28">
      {kicker && <p className="tnum mb-3 text-caption font-bold text-ink-muted">{kicker}</p>}
      <h1 className="display max-w-2xl text-h2-sm leading-[1.02] text-forest md:text-h2">{title}</h1>
      <p role={role} className="mt-4 max-w-xl text-lead text-ink-muted">
        {children}
      </p>
      <div className="mt-8">{action}</div>
    </section>
  )
}
