import { errorMessage } from '../../i18n/errors'
import { ConfirmDialog } from '../../components/ui/Dialog'
import { useDeleteTrail } from './mutations'

interface DeleteTrailDialogProps {
  trail: { id: number; name: string }
  open: boolean
  onClose: () => void
  /** Leave the trail's page here if it is open; its cached data goes right after. */
  onDeleted: () => void | Promise<void>
}

/** Asks, deletes, and on failure stays open with the reason. */
export function DeleteTrailDialog({ trail, open, onClose, onDeleted }: DeleteTrailDialogProps) {
  const remove = useDeleteTrail(trail.id)

  const close = () => {
    if (remove.isPending) return
    remove.reset()
    onClose()
  }
  const confirm = async () => {
    try {
      await remove.mutateAsync()
    } catch {
      return // shown in the dialog
    }
    await onDeleted()
    remove.forget()
  }

  return (
    <ConfirmDialog
      open={open}
      onClose={close}
      onConfirm={() => void confirm()}
      title="Brisanje staze"
      description={
        <>
          Staza <span className="font-bold wrap-break-word text-ink">„{trail.name}“</span> biće trajno obrisana, zajedno sa
          njenim prelascima, ocenama i komentarima.
        </>
      }
      confirmLabel={remove.isPending ? 'Brišemo…' : 'Obriši stazu'}
      pending={remove.isPending}
      error={remove.error ? `Staza nije obrisana. ${errorMessage(remove.error)}` : undefined}
    />
  )
}
