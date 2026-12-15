import { isApiError } from '../../api/errors'
import { ConfirmDialog } from '../../components/ui/Dialog'
import { errorMessage } from '../../i18n/errors'
import { formatDate } from '../../lib/format'
import type { Transit } from '../../types/api'
import { useDeleteTransit } from './queries'

interface DeleteTransitDialogProps {
  transit: Transit
  onClose: () => void
  onDeleted: () => void
}

/** Mounted while asking. On failure it stays open with the reason. */
export function DeleteTransitDialog({ transit, onClose, onDeleted }: DeleteTransitDialogProps) {
  const remove = useDeleteTransit(transit)
  const reason =
    isApiError(remove.error) && remove.error.code === 'FORBIDDEN'
      ? 'Možete brisati samo svoje prelaske.'
      : remove.error && errorMessage(remove.error)

  return (
    <ConfirmDialog
      open
      onClose={() => !remove.isPending && onClose()}
      onConfirm={() => remove.mutate(undefined, { onSuccess: onDeleted })}
      title="Brisanje prelaska"
      description={
        <>
          Prelazak staze <span className="font-bold wrap-break-word text-ink">„{transit.trail_name}“</span> od{' '}
          {formatDate(transit.date)} biće trajno obrisan iz dnevnika i sa strane staze.
        </>
      }
      confirmLabel={remove.isPending ? 'Brišemo…' : 'Obriši prelazak'}
      pending={remove.isPending}
      error={reason ? `Prelazak nije obrisan. ${reason}` : undefined}
    />
  )
}
