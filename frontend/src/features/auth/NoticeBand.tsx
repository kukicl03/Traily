import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

/**
 * Warning band (DESIGN.md: warning-bg + warning text), used for the 423 lockout and for an
 * expired session. A status region, so its appearance is announced once.
 */
export function NoticeBand({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children?: ReactNode }) {
  return (
    <div role="status" className="flex items-start gap-3 rounded-ui bg-warning-bg px-4 py-3.5 text-warning">
      <Icon aria-hidden className="mt-0.5 size-5 shrink-0" />
      <div className="min-w-0">
        <p className="text-small font-bold">{title}</p>
        {children && <div className="mt-0.5 text-small">{children}</div>}
      </div>
    </div>
  )
}
