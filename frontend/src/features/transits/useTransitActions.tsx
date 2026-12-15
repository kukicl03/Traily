// "Izmeni" and "Obriši" for the user's own crossings, on the trail page and in the journal alike:
// one pair of dialogs per list, opened from its rows.
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { formatDate } from '../../lib/format'
import type { Transit } from '../../types/api'
import { DeleteTransitDialog } from './DeleteTransitDialog'
import { TransitDialog } from './TransitDialog'

const action =
  'inline-flex min-h-11 items-center gap-1.5 rounded-pill px-3 text-small font-semibold text-forest transition-colors hover:bg-forest/10'

interface TransitActions {
  buttons: (transit: Transit) => ReactNode
  dialogs: ReactNode
}

export function useTransitActions({ onSaved, onDeleted }: { onSaved: () => void; onDeleted: () => void }): TransitActions {
  const [editing, setEditing] = useState<Transit | null>(null)
  const [deleting, setDeleting] = useState<Transit | null>(null)

  return {
    buttons: (t) => {
      const which = `prelazak staze ${t.trail_name}, ${formatDate(t.date)}`
      return (
        <div className="-ml-3 flex">
          <button type="button" className={action} aria-label={`Izmeni ${which}`} onClick={() => setEditing(t)}>
            <Pencil aria-hidden className="size-4" />
            Izmeni
          </button>
          <button type="button" className={action} aria-label={`Obriši ${which}`} onClick={() => setDeleting(t)}>
            <Trash2 aria-hidden className="size-4" />
            Obriši
          </button>
        </div>
      )
    },
    dialogs: (
      <>
        <TransitDialog
          open={editing !== null}
          transit={editing ?? undefined}
          trail={editing ? { id: editing.trail_id, name: editing.trail_name } : { id: 0, name: '' }}
          onClose={() => setEditing(null)}
          onSaved={onSaved}
        />
        {deleting && (
          <DeleteTransitDialog
            key={deleting.id}
            transit={deleting}
            onClose={() => setDeleting(null)}
            onDeleted={() => {
              setDeleting(null)
              onDeleted()
            }}
          />
        )}
      </>
    ),
  }
}
