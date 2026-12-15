import { CircleAlert, RotateCcw } from 'lucide-react'
import { isNotImplemented } from '../../api/errors'
import { errorMessage } from '../../i18n/errors'
import { Button } from '../ui/Button'
import { NotAvailable } from './NotAvailable'
import { StatePanel } from './StatePanel'

interface ErrorStateProps {
  error: unknown
  /** Shown as "Pokušaj ponovo"; omit when retrying makes no sense (e.g. 403, 404). */
  onRetry?: () => void
  title?: string
  /** Names the feature in the 501 panel. */
  feature?: string
  headingLevel?: 2 | 3
}

/**
 * Error state for a data view. The message comes from the error `code` (never raw server text);
 * a 501 stub renders the neutral NotAvailable panel instead of an error.
 */
export function ErrorState({ error, onRetry, title = 'Podaci nisu učitani', feature, headingLevel }: ErrorStateProps) {
  if (isNotImplemented(error)) return <NotAvailable feature={feature} headingLevel={headingLevel} />
  return (
    <StatePanel
      role="alert"
      title={title}
      icon={<CircleAlert aria-hidden className="size-5 text-danger" />}
      headingLevel={headingLevel}
      action={
        onRetry && (
          <Button variant="secondary" icon={<RotateCcw aria-hidden className="size-4" />} onClick={onRetry}>
            Pokušaj ponovo
          </Button>
        )
      }
    >
      {errorMessage(error)}
    </StatePanel>
  )
}
