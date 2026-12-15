// Approving asks once; rejecting needs a reason (SPEC §3.2, required by API.md §5). The Engine sends
// the email to the applicant either way.
import { useEffect, useRef, useState } from 'react'
import { isApiError } from '../../api/errors'
import { FormAlert } from '../../components/feedback/SuccessStatus'
import { Button } from '../../components/ui/Button'
import { ConfirmDialog, Dialog } from '../../components/ui/Dialog'
import { TextAreaField } from '../../components/ui/Field'
import { errorMessage } from '../../i18n/errors'
import type { RoleRequest } from '../../types/api'
import { isOutdated } from './mutations'

function failure(error: unknown, action: string): string {
  if (isOutdated(error)) return 'O ovom zahtevu je već odlučeno ili više ne postoji. Lista je osvežena.'
  if (isApiError(error) && error.code === 'NOT_IMPLEMENTED') return `Zahtev nije ${action}. Odlučivanje još nije dostupno na serveru.`
  return `Zahtev nije ${action}. ${errorMessage(error)}`
}

function Applicant({ request }: { request: RoleRequest }) {
  return (
    <>
      <strong className="wrap-anywhere text-ink">{`${request.user.first_name} ${request.user.last_name}`}</strong> (
      <span className="wrap-anywhere">{request.user.email}</span>)
    </>
  )
}

interface DecisionDialogProps {
  request: RoleRequest
  open: boolean
  pending: boolean
  error: unknown
  onClose: () => void
}

export function ApproveDialog({ request, open, pending, error, onClose, onApprove }: DecisionDialogProps & { onApprove: () => void }) {
  return (
    <ConfirmDialog
      open={open}
      onClose={onClose}
      onConfirm={onApprove}
      title="Odobravanje zahteva"
      description={
        <p>
          <Applicant request={request} /> dobija ulogu autora i može da objavljuje staze. Odluka stiže i imejlom.
        </p>
      }
      confirmLabel={pending ? 'Odobravamo…' : 'Odobri zahtev'}
      pending={pending}
      error={error ? failure(error, 'odobren') : undefined}
    />
  )
}

/** Mount it anew for every request (`key`), so a reason never carries over to another applicant. */
export function RejectDialog({ request, open, pending, error, onClose, onReject }: DecisionDialogProps & { onReject: (reason: string) => void }) {
  const [reason, setReason] = useState('')
  const [missing, setMissing] = useState(false)
  const form = useRef<HTMLFormElement>(null)
  const sent = useRef(false)
  // `pending` arrives a render later than a second click.
  useEffect(() => {
    if (!pending) sent.current = false
  }, [pending, error])

  const refused = isApiError(error) && error.code === 'VALIDATION_ERROR'
  const fieldError = missing ? 'Napišite razlog odbijanja.' : refused ? 'Server nije prihvatio ovaj razlog. Izmenite ga.' : undefined
  const focusReason = () => form.current?.querySelector('textarea')?.focus()
  // `autoFocus` would act while the dialog is still closed.
  useEffect(() => {
    if (open || refused) focusReason()
  }, [open, refused])

  const submit = () => {
    const text = reason.trim()
    if (!text) {
      setMissing(true)
      focusReason()
      return
    }
    if (pending || sent.current) return
    sent.current = true
    onReject(text)
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      dismissOnBackdrop={reason.trim() === ''}
      title="Odbijanje zahteva"
      description={
        <p>
          <Applicant request={request} /> zadržava dosadašnju ulogu i može da pošalje novi zahtev.
        </p>
      }
      actions={
        <>
          <Button variant="secondary" onClick={onClose} disabled={pending}>
            Odustani
          </Button>
          <Button variant="primary" onClick={submit} disabled={pending} aria-busy={pending || undefined}>
            {pending ? 'Odbijamo…' : 'Odbij zahtev'}
          </Button>
        </>
      }
    >
      <form
        ref={form}
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <TextAreaField
          label="Razlog odbijanja"
          name="reason"
          help="Podnosilac dobija ovaj tekst imejlom i vidi ga na strani „Postani autor“."
          rows={5}
          required
          value={reason}
          readOnly={pending}
          error={fieldError}
          onChange={(e) => {
            setReason(e.target.value)
            setMissing(false)
          }}
        />
      </form>
      <FormAlert>{!!error && !refused && failure(error, 'odbijen')}</FormAlert>
    </Dialog>
  )
}
