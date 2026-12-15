import type { ReactNode } from 'react'
import { RotateCcw } from 'lucide-react'
import { isNotImplemented } from '../../api/errors'
import { Button } from '../../components/ui/Button'
import { errorMessage } from '../../i18n/errors'

/** Heading of an administrator page: smaller than on public pages, with room for one line beside it. */
export function AdminHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
      <title>{`${title} – Administracija – Traily`}</title>
      <h1 className="display text-[32px] leading-tight text-forest md:text-h2-sm">{title}</h1>
      {children}
    </div>
  )
}

/** Breaks a long address before the "@" rather than in the middle of a word. */
export function Email({ children }: { children: string }) {
  const at = children.lastIndexOf('@')
  return (
    <span className="wrap-anywhere">
      {children.slice(0, at)}
      <wbr />
      {children.slice(at)}
    </span>
  )
}

/** One quiet line for a part of a page without data: not finished on the Engine, or failed. `what` is a feminine noun. */
export function PartNote({ error, what, onRetry }: { error: unknown; what: string; onRetry: () => void }) {
  if (isNotImplemented(error)) return <p className="py-4 text-small text-ink-muted">{what} još nije dostupna na serveru.</p>
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-x-4 py-2 text-small text-ink-muted">
      <p>
        {what} nije učitana. {errorMessage(error)}
      </p>
      <Button variant="tertiary" icon={<RotateCcw aria-hidden className="size-4" />} onClick={onRetry}>
        Pokušaj ponovo
      </Button>
    </div>
  )
}
