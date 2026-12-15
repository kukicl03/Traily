// A new comment (SPEC §3.7): title, text and an optional photograph. The contract has no editing.
import { useEffect, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { isApiError } from '../../api/errors'
import { useAuth } from '../../auth/useAuth'
import { RestoredDraft } from '../../components/feedback/RestoredDraft'
import { FormAlert } from '../../components/feedback/SuccessStatus'
import { Button } from '../../components/ui/Button'
import { ConfirmDialog } from '../../components/ui/Dialog'
import { TextAreaField, TextField } from '../../components/ui/Field'
import { applyServerErrors } from '../../lib/serverErrors'
import type { ServerFields } from '../../lib/serverErrors'
import { commentDraft, readDraft, useUnsavedGuard } from '../../lib/useUnsavedGuard'
import { useAddComment } from '../trails/mutations'
import { ImagePicker } from '../uploads/ImagePicker'

const TITLE_MAX = 150

const commentSchema = z.object({
  title: z.string().trim().min(1, 'Upišite naslov.').max(TITLE_MAX, `Naslov može imati najviše ${TITLE_MAX} znakova.`),
  text: z.string().trim().min(1, 'Upišite komentar.'),
  image_url: z.string().nullable(),
})
type CommentValues = z.infer<typeof commentSchema>

const empty: CommentValues = { title: '', text: '', image_url: null }

const serverFields: ServerFields<CommentValues> = {
  title: { field: 'title', message: `Proverite naslov (najviše ${TITLE_MAX} znakova).` },
  text: { field: 'text', message: 'Proverite tekst komentara.' },
  image_url: { field: 'image_url', message: 'Izaberite drugu fotografiju.' },
}

export function CommentForm({ trailId, onCancel, onSaved }: { trailId: number; onCancel: () => void; onSaved: () => void }) {
  const { user, loggingOut } = useAuth()
  const add = useAddComment(trailId)
  const [formError, setFormError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [discarding, setDiscarding] = useState(false)
  const draftId = commentDraft(user?.id, trailId)
  const [draft] = useState(() => readDraft<CommentValues>(draftId))
  const [restored, setRestored] = useState(draft !== null)

  const {
    register,
    control,
    handleSubmit,
    getValues,
    reset,
    setError,
    setFocus,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<CommentValues>({ resolver: zodResolver(commentSchema), defaultValues: empty, mode: 'onTouched' })
  const guard = useUnsavedGuard({ dirty: isDirty, draft: draftId, getValues, loggingOut })

  useEffect(() => {
    if (draft) reset(draft, { keepDefaultValues: true })
    setFocus('title')
  }, [draft, reset, setFocus])

  const onSubmit = handleSubmit(async (input) => {
    setFormError(uploading ? 'Sačekajte da se fotografija otpremi, pa pokušajte ponovo.' : null)
    if (uploading) return
    try {
      await add.mutateAsync(input)
      guard.release()
      onSaved()
    } catch (error) {
      const message = applyServerErrors({ setError, setFocus }, error, serverFields)
      setFormError(isApiError(error) && error.code === 'NOT_FOUND' ? 'Ova staza više ne postoji.' : message)
    }
  })

  const leave = () => {
    guard.release()
    onCancel()
  }

  return (
    <form
      noValidate
      aria-label="Novi komentar"
      className="mb-10 flex max-w-[68ch] flex-col gap-5 border-b border-line pb-10"
      onSubmit={(e) => {
        if (isSubmitting) e.preventDefault()
        else void onSubmit(e)
      }}
    >
      {restored && (
        <RestoredDraft
          onDiscard={() => {
            guard.discard()
            reset()
            setRestored(false)
          }}
        />
      )}
      <TextField label="Naslov" autoComplete="off" aria-required error={errors.title?.message} {...register('title')} />
      <TextAreaField
        label="Komentar"
        rows={6}
        aria-required
        help="Šta bi trebalo da zna neko ko sutra kreće na ovu stazu?"
        error={errors.text?.message}
        {...register('text')}
      />
      <Controller
        control={control}
        name="image_url"
        render={({ field, fieldState }) => (
          <ImagePicker
            label="Fotografija"
            alt="Fotografija uz komentar"
            value={field.value}
            onChange={field.onChange}
            onBusyChange={setUploading}
            withoutPhoto="Komentar možete objaviti i bez nje."
            error={fieldState.error?.message}
          />
        )}
      />
      <FormAlert>{formError && `Komentar nije objavljen. ${formError}`}</FormAlert>
      <div className="flex flex-col-reverse gap-3 md:flex-row">
        <Button onClick={() => (isDirty ? setDiscarding(true) : leave())}>Odustani</Button>
        <Button type="submit" variant="primary" disabled={isSubmitting} aria-busy={isSubmitting || undefined}>
          {isSubmitting ? 'Objavljujemo…' : 'Objavi komentar'}
        </Button>
      </div>
      <ConfirmDialog
        open={discarding || guard.asking}
        onClose={() => {
          setDiscarding(false)
          guard.stay()
        }}
        onConfirm={discarding ? leave : guard.leave}
        title="Odbaciti komentar?"
        description="Komentar nije objavljen, a uneti tekst biće izgubljen."
        confirmLabel="Odbaci komentar"
        cancelLabel="Nastavi unos"
      />
    </form>
  )
}
