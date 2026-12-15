// Accessible modal on the native <dialog> + showModal(): the browser traps focus, makes the page
// behind inert, closes on Esc and returns focus to the opener. We add the title/description
// wiring, backdrop click to close, a page scroll lock and the Outdoor Editorial look
// (Paper ground, hairline, rounded-ui, the one allowed `shadow-float`).
import { useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { X } from 'lucide-react'
import { FormAlert } from '../feedback/SuccessStatus'
import { Button } from './Button'

interface DialogProps {
  open: boolean
  /** Called for Esc, the close button and a backdrop click. */
  onClose: () => void
  title: string
  description?: ReactNode
  children?: ReactNode
  /** Action buttons, right-aligned; put the primary action last. */
  actions?: ReactNode
  /** Close on a click outside the panel. Off for forms with unsaved input. */
  dismissOnBackdrop?: boolean
  /** `sheet` sits on the bottom edge, full width (phone filters). */
  placement?: 'center' | 'sheet'
}

const placements = {
  center: 'm-auto max-h-[calc(100dvh-32px)] w-[calc(100%-32px)] max-w-lg rounded-ui border border-line',
  sheet: 'mx-0 mt-auto mb-0 max-h-[85dvh] w-full max-w-none rounded-t-[20px] border-0 pb-[env(safe-area-inset-bottom)]',
}

export function Dialog({ open, onClose, title, description, children, actions, dismissOnBackdrop = true, placement = 'center' }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  // A second Esc in a row closes a <dialog> in Chrome whatever we answer; if the parent keeps it
  // open (to ask about unsaved input), it has to be shown again.
  const [forced, setForced] = useState(0)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open, forced])

  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={`${id}-title`}
      aria-describedby={description ? `${id}-desc` : undefined}
      onClose={() => {
        if (!open) return
        onClose()
        setForced((n) => n + 1)
      }}
      onCancel={(e) => {
        // Keep React state the source of truth: Esc asks the parent to close.
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (dismissOnBackdrop && e.target === e.currentTarget) onClose()
      }}
      className={`overflow-y-auto overscroll-contain bg-paper p-0 text-ink shadow-float backdrop:bg-ink/40 ${placements[placement]}`}
    >
      <div className={`flex flex-col gap-5 ${placement === 'sheet' ? 'px-4 pt-5 pb-4 md:px-6' : 'p-6 md:p-8'}`}>
        <div className="flex items-start justify-between gap-4">
          <h2 id={`${id}-title`} className="display text-h3 text-forest">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zatvori"
            className="-mt-1 -mr-2 grid size-11 shrink-0 place-items-center rounded-pill text-ink transition-colors hover:bg-stone"
          >
            <X aria-hidden className="size-5" />
          </button>
        </div>
        {description && (
          <div id={`${id}-desc`} className="text-body text-ink-muted">
            {description}
          </div>
        )}
        {children}
        {actions && <div className="flex flex-col-reverse gap-3 md:flex-row md:justify-end">{actions}</div>}
      </div>
    </dialog>
  )
}

interface ConfirmDialogProps {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  description: ReactNode
  /** Uses the action's verb: "Obriši prelazak". */
  confirmLabel: string
  cancelLabel?: string
  pending?: boolean
  /** Why the last try failed; the dialog stays open. */
  error?: string
}

/** Confirmation for destructive or irreversible actions (delete, reject). */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Odustani',
  pending = false,
  error,
}: ConfirmDialogProps) {
  // `pending` arrives a render later, so the second click of a double click would confirm again.
  const confirmed = useRef(false)
  useEffect(() => {
    if (!pending) confirmed.current = false
  }, [pending, error, open])
  const confirm = () => {
    if (!open || confirmed.current) return
    confirmed.current = true
    onConfirm()
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      actions={
        <>
          {/* Initial focus on the safe choice for destructive confirmations. */}
          <Button variant="secondary" onClick={onClose} disabled={pending} autoFocus>
            {cancelLabel}
          </Button>
          <Button variant="primary" onClick={confirm} disabled={pending} aria-busy={pending || undefined}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <FormAlert>{error}</FormAlert>
    </Dialog>
  )
}
