// Everything PUT /users/me accepts (API.md §4). The Engine takes the whole profile every time.
import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, FormProvider, useForm } from 'react-hook-form'
import { isApiError } from '../../api/errors'
import { useAuth } from '../../auth/useAuth'
import { FormAlert, SuccessStatus } from '../../components/feedback/SuccessStatus'
import { Button } from '../../components/ui/Button'
import { ConfirmDialog } from '../../components/ui/Dialog'
import { applyServerErrors } from '../../lib/serverErrors'
import type { ServerFields } from '../../lib/serverErrors'
import { useUnsavedGuard } from '../../lib/useUnsavedGuard'
import type { User } from '../../types/api'
import { EmailField, FieldGroup, PersonalFields } from '../auth/PersonalFields'
import { profileSchema, registerServerMessages } from '../auth/schemas'
import type { ProfileValues } from '../auth/schemas'
import { ImagePicker } from '../uploads/ImagePicker'
import { useSaveProfile } from './api'

const FIELDS = [
  'profile_image_url',
  'first_name',
  'last_name',
  'birth_date',
  'gender',
  'country',
  'street',
  'street_number',
  'email',
] as const satisfies readonly (keyof ProfileValues)[]

const serverFields = Object.fromEntries(
  FIELDS.map((field) => [field, { field, message: registerServerMessages[field] ?? 'Izaberite drugu fotografiju.' }]),
) as ServerFields<ProfileValues>

const toValues = (user: User) => Object.fromEntries(FIELDS.map((field) => [field, user[field]])) as unknown as ProfileValues

export function ProfileForm({ user }: { user: User }) {
  const { loggingOut } = useAuth()
  const save = useSaveProfile()
  const [formError, setFormError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [uploading, setUploading] = useState(false)

  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: toValues(user),
    mode: 'onTouched',
  })
  const {
    control,
    handleSubmit,
    getValues,
    reset,
    setError,
    setFocus,
    formState: { isDirty, isSubmitting },
  } = form
  const guard = useUnsavedGuard({ dirty: isDirty, draft: null, getValues, loggingOut })

  const onSubmit = handleSubmit(
    async (input) => {
      setSaved(false)
      setFormError(uploading ? 'Sačekajte da se fotografija otpremi, pa pokušajte ponovo.' : null)
      if (uploading) return
      try {
        reset(toValues(await save.mutateAsync(input)))
        setSaved(true)
      } catch (error) {
        if (isApiError(error) && error.code === 'CONFLICT') {
          setError('email', { message: 'Ovu adresu već koristi drugi nalog.' })
          setFocus('email')
          setFormError('Ovu email adresu već koristi drugi nalog.')
          return
        }
        setFormError(applyServerErrors({ setError, setFocus }, error, serverFields))
      }
    },
    () => setSaved(false),
  )

  return (
    <FormProvider {...form}>
      <form
        noValidate
        aria-label="Vaši podaci"
        className="flex flex-col gap-8"
        onSubmit={(e) => {
          if (isSubmitting) e.preventDefault()
          else void onSubmit(e)
        }}
      >
        <Controller
          control={control}
          name="profile_image_url"
          render={({ field, fieldState }) => (
            <ImagePicker
              label="Profilna fotografija"
              alt="Vaša profilna fotografija"
              shape="avatar"
              value={field.value}
              onChange={field.onChange}
              onBusyChange={setUploading}
              withoutPhoto="Bez nje se prikazuju vaši inicijali."
              error={fieldState.error?.message}
            />
          )}
        />
        <PersonalFields />
        <FieldGroup legend="Prijava">
          <EmailField help="Sa ovom adresom se prijavljujete." />
        </FieldGroup>
        <div className="flex flex-col gap-4 border-t border-line pt-6">
          <FormAlert>{formError && `Izmene nisu sačuvane. ${formError}`}</FormAlert>
          <SuccessStatus>{saved && !isDirty ? 'Izmene su sačuvane.' : null}</SuccessStatus>
          <div className="flex flex-col gap-3 md:flex-row">
            <Button type="submit" variant="primary" disabled={isSubmitting} aria-busy={isSubmitting || undefined}>
              {isSubmitting ? 'Čuvamo…' : 'Sačuvaj izmene'}
            </Button>
            {isDirty && !isSubmitting && (
              <Button
                variant="tertiary"
                onClick={() => {
                  reset()
                  setFormError(null)
                }}
              >
                Poništi izmene
              </Button>
            )}
          </div>
        </div>
      </form>
      <ConfirmDialog
        open={guard.asking}
        onClose={guard.stay}
        onConfirm={guard.leave}
        title="Napuštate profil?"
        description="Izmene koje niste sačuvali biće izgubljene."
        confirmLabel="Napusti bez čuvanja"
        cancelLabel="Nastavi unos"
      />
    </FormProvider>
  )
}
