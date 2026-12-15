import { useState } from 'react'
import { isApiError } from '../../api/errors'
import { ConfirmDialog } from '../../components/ui/Dialog'
import { errorMessage } from '../../i18n/errors'
import type { User } from '../../types/api'
import { useDeleteUser } from './mutations'

function failure(error: unknown): string {
  if (isApiError(error) && error.code === 'NOT_FOUND') return 'Ovaj nalog više ne postoji. Lista je osvežena.'
  if (isApiError(error) && error.code === 'NOT_IMPLEMENTED') return 'Nalog nije obrisan. Brisanje korisnika još nije dostupno na serveru.'
  if (isApiError(error) && error.code === 'FORBIDDEN') return 'Nalog nije obrisan. Server ne dozvoljava brisanje ovog naloga.'
  return `Nalog nije obrisan. ${errorMessage(error)}`
}

interface DeleteUserDialogProps {
  /** Whose account; null while the dialog is closed. */
  user: User | null
  onClose: () => void
  onDeleted: (user: User) => void
}

/** Says whose account goes and what goes with it (MODEL.md, CASCADE); on failure stays open with the reason. */
export function DeleteUserDialog({ user, onClose, onDeleted }: DeleteUserDialogProps) {
  const remove = useDeleteUser()
  // The text stays while the dialog closes.
  const [last, setLast] = useState(user)
  if (user && user !== last) setLast(user)
  const shown = user ?? last

  const close = () => {
    if (remove.isPending) return
    remove.reset()
    onClose()
  }

  return (
    <ConfirmDialog
      open={user !== null}
      onClose={close}
      onConfirm={() => {
        if (user)
          remove.mutate(user, {
            onSuccess: () => {
              remove.reset()
              onDeleted(user)
            },
          })
      }}
      title="Brisanje naloga"
      description={
        shown && (
          <>
            <p>
              Nalog <strong className="wrap-anywhere text-ink">{`${shown.first_name} ${shown.last_name}`}</strong> (
              <span className="wrap-anywhere">{shown.email}</span>) biće trajno obrisan, zajedno sa prelascima, ocenama i
              komentarima tog korisnika.
            </p>
            {shown.role !== 'hiker' && (
              <p className="mt-3">
                Brišu se i sve staze koje je korisnik objavio, sa svim što su drugi na njima zabeležili.
                {shown.role === 'admin' && ' Ovaj nalog ima ulogu administratora.'}
              </p>
            )}
            <p className="mt-3 font-semibold text-ink">Brisanje ne može da se poništi.</p>
          </>
        )
      }
      confirmLabel={remove.isPending ? 'Brišemo…' : 'Obriši nalog'}
      pending={remove.isPending}
      error={remove.error ? failure(remove.error) : undefined}
    />
  )
}
