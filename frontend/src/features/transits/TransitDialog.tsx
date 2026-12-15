// "Zabeleži prelazak" and "Izmeni" in one dialog. Closing with unsaved input asks first, inside the
// same dialog (the form stays mounted behind the question, so nothing typed is lost).
import { Suspense, useState } from 'react'
import { LoadingRegion, Skeleton } from '../../components/feedback/Skeleton'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { lazyForm } from '../../lib/lazyForm'
import type { Transit } from '../../types/api'
import { TrailPicker } from './TrailPicker'
import type { CrossedTrail } from './TransitForm'

const { Form: TransitForm, usePreload } = lazyForm(() => import('./TransitForm').then((m) => m.TransitForm))

const loading = (
  <LoadingRegion label="Učitavamo obrazac…" className="grid gap-5">
    <Skeleton className="h-12 w-full" />
    <Skeleton className="h-12 w-full" />
    <Skeleton className="h-11 w-2/3" />
  </LoadingRegion>
)

interface TransitDialogProps {
  open: boolean
  onClose: () => void
  /** After the save; closes the dialog itself. */
  onSaved: (trail: CrossedTrail) => void
  /** Without a trail (the journal) the dialog first asks which one. */
  trail?: CrossedTrail
  transit?: Transit
}

export function TransitDialog({ open, onClose, onSaved, trail: given, transit }: TransitDialogProps) {
  usePreload()
  const [picked, setPicked] = useState<CrossedTrail>()
  const [dirty, setDirty] = useState(false)
  const [asking, setAsking] = useState(false)
  const trail = given ?? picked

  const close = () => {
    setPicked(undefined)
    setDirty(false)
    setAsking(false)
    onClose()
  }
  const requestClose = () => (dirty ? setAsking(true) : close())

  return (
    <Dialog
      open={open}
      onClose={asking ? () => setAsking(false) : requestClose}
      dismissOnBackdrop={false}
      title={asking ? 'Odbaciti unos?' : transit ? 'Izmena prelaska' : 'Zabeleži prelazak'}
      description={
        asking ? (
          'Prelazak nije sačuvan, a uneti podaci biće izgubljeni.'
        ) : trail ? (
          <span className="wrap-break-word">
            Staza <span className="font-bold text-ink">{trail.name}</span>
          </span>
        ) : (
          'Koju stazu ste prešli?'
        )
      }
    >
      {asking && (
        <div className="flex flex-col-reverse gap-3 md:flex-row md:justify-end">
          <Button onClick={close}>Odbaci unos</Button>
          <Button variant="primary" autoFocus onClick={() => setAsking(false)}>
            Nastavi unos
          </Button>
        </div>
      )}
      {/* The form exists only while the dialog is open: every opening starts fresh. */}
      {open && (
        <div hidden={asking}>
          {trail ? (
            <>
              {!given && (
                <Button
                  variant="tertiary"
                  className="-mt-4 mb-3 -ml-2"
                  onClick={() => {
                    setPicked(undefined)
                    setDirty(false)
                  }}
                >
                  Izaberi drugu stazu
                </Button>
              )}
              <Suspense fallback={loading}>
                <TransitForm
                  key={trail.id}
                  trail={trail}
                  transit={transit}
                  onDirtyChange={setDirty}
                  onCancel={requestClose}
                  onSaved={() => {
                    close()
                    onSaved(trail)
                  }}
                />
              </Suspense>
            </>
          ) : (
            <TrailPicker onPick={setPicked} />
          )}
        </div>
      )}
    </Dialog>
  )
}
