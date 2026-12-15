import { Hourglass } from 'lucide-react'
import { StatePanel } from './StatePanel'

interface NotAvailableProps {
  /** What the user was trying to see, e.g. "Popularne staze". Optional. */
  feature?: string
  headingLevel?: 2 | 3
}

/** Neutral panel for routes that still return 501 NOT_IMPLEMENTED (CLAUDE.md): never an error. */
export function NotAvailable({ feature, headingLevel }: NotAvailableProps) {
  return (
    <StatePanel
      role="status"
      title="Funkcija još nije dostupna"
      icon={<Hourglass aria-hidden className="size-5" />}
      headingLevel={headingLevel}
    >
      {feature ? `${feature}: ova` : 'Ova'} funkcija je u pripremi na serveru i pojaviće se ovde čim bude
      spremna.
    </StatePanel>
  )
}
