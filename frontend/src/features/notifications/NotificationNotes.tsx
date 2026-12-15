// What the list cannot show right now, said quietly where the notifications are.
import { CloudOff, Hourglass } from 'lucide-react'
import { isNotImplemented } from '../../api/errors'
import { errorMessage } from '../../i18n/errors'
import { useRealtime } from '../../realtime/useRealtime'

const note = 'flex items-start gap-2 text-caption text-ink-muted'

/** Only for longer interruptions; the rest of the application does not depend on the connection. */
export function OutageNote({ className = '' }: { className?: string }) {
  const { outage } = useRealtime()
  return (
    <div role="status" className={`empty:hidden ${className}`}>
      {outage && (
        <p className={note}>
          <CloudOff aria-hidden className="mt-0.5 size-4 shrink-0" />
          Nova obaveštenja trenutno ne stižu uživo. Vezu pokušavamo da uspostavimo ponovo.
        </p>
      )}
    </div>
  )
}

/** Beside live notifications, when the list on the Engine is not there to complete them. */
export function HistoryNote({ error, className = '' }: { error: unknown; className?: string }) {
  if (!error) return null
  return (
    <p className={`${note} ${className}`}>
      <Hourglass aria-hidden className="mt-0.5 size-4 shrink-0" />
      <span>
        {isNotImplemented(error)
          ? 'Istorija obaveštenja još nije dostupna na serveru. Ovde su samo ona koja stignu dok je aplikacija otvorena.'
          : `Ranija obaveštenja nisu učitana. ${errorMessage(error)}`}
      </span>
    </p>
  )
}
