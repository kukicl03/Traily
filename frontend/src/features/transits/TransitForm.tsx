// The fields of one crossing (SPEC §3.4), shown inside TransitDialog.
import { useEffect, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { isApiError } from '../../api/errors'
import { useAuth } from '../../auth/useAuth'
import { RestoredDraft } from '../../components/feedback/RestoredDraft'
import { FormAlert } from '../../components/feedback/SuccessStatus'
import { Button } from '../../components/ui/Button'
import { ChoiceGroup, TextField } from '../../components/ui/Field'
import { transitWeatherIcon } from '../../components/weather/transitWeather'
import { transitWeatherLabel } from '../../i18n/labels'
import { formatDuration, formatKm } from '../../lib/format'
import { applyServerErrors } from '../../lib/serverErrors'
import { clearDraft, readDraft, useDraftCopy } from '../../lib/useUnsavedGuard'
import type { Transit, TransitInput } from '../../types/api'
import { todayIso } from '../auth/schemas'
import { ImagePicker } from '../uploads/ImagePicker'
import { useSaveTransit } from './queries'
import { TRANSIT_WEATHER, emptyTransit, toTransitValues, transitSchema, transitServerFields } from './schema'
import type { TransitFormValues } from './schema'

/** The trail of a crossing; the author's figures are shown as a hint when they are known. */
export interface CrossedTrail {
  id: number
  name: string
  length_km?: number
  estimated_duration_min?: number
}

const weatherOptions = TRANSIT_WEATHER.map((value) => {
  const Icon = transitWeatherIcon[value]
  return { value, label: transitWeatherLabel[value], icon: <Icon aria-hidden className="size-4" /> }
})

interface TransitFormProps {
  trail: CrossedTrail
  /** Set when an existing crossing is edited. */
  transit?: Transit
  onDirtyChange: (dirty: boolean) => void
  onCancel: () => void
  onSaved: () => void
}

export function TransitForm({ trail, transit, onDirtyChange, onCancel, onSaved }: TransitFormProps) {
  const { user, loggingOut } = useAuth()
  const save = useSaveTransit(trail.id, transit)
  const [formError, setFormError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const draftId = `traily:nacrt-prelaska:${user?.id}:${transit ? `izmena-${transit.id}` : trail.id}`
  const [draft] = useState(() => readDraft<TransitFormValues>(draftId))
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
  } = useForm<TransitFormValues, unknown, TransitInput>({
    resolver: zodResolver(transitSchema) as never,
    defaultValues: transit ? toTransitValues(transit) : emptyTransit,
    mode: 'onTouched',
  })
  const { release } = useDraftCopy({ dirty: isDirty, draft: draftId, getValues, loggingOut })

  useEffect(() => {
    if (draft) reset(draft, { keepDefaultValues: true })
  }, [draft, reset])
  useEffect(() => onDirtyChange(isDirty), [isDirty, onDirtyChange])

  const onSubmit = handleSubmit(async (input) => {
    setFormError(uploading ? 'Sačekajte da se fotografija otpremi, pa pokušajte ponovo.' : null)
    if (uploading) return
    try {
      await save.mutateAsync(input)
      release()
      onSaved()
    } catch (error) {
      const message = applyServerErrors({ setError, setFocus }, error, transitServerFields)
      const gone = isApiError(error) && error.code === 'NOT_FOUND'
      const foreign = isApiError(error) && error.code === 'FORBIDDEN'
      setFormError(
        gone
          ? transit
            ? 'Ovaj prelazak više ne postoji, pa izmene nisu sačuvane.'
            : 'Ova staza više ne postoji, pa prelazak nije sačuvan.'
          : foreign
            ? 'Možete menjati samo svoje prelaske.'
            : message,
      )
    }
  })

  const required = { 'aria-required': true, autoComplete: 'off' } as const

  return (
    <form
      noValidate
      aria-label={transit ? 'Izmena prelaska' : 'Novi prelazak'}
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        // Enter in a field must not send the crossing a second time.
        if (isSubmitting) e.preventDefault()
        else void onSubmit(e)
      }}
    >
      {restored && (
        <RestoredDraft
          onDiscard={() => {
            clearDraft(draftId)
            reset()
            setRestored(false)
          }}
        />
      )}
      <TextField label="Datum prelaska" type="date" max={todayIso()} error={errors.date?.message} {...required} {...register('date')} />

      <fieldset>
        <legend className="mb-1.5 text-caption font-bold text-ink">Trajanje</legend>
        <div className="grid grid-cols-2 gap-4">
          <TextField
            label="Sati"
            suffix="h"
            inputMode="numeric"
            error={errors.duration?.hours?.message}
            {...required}
            {...register('duration.hours')}
          />
          <TextField
            label="Minuti"
            suffix="min"
            inputMode="numeric"
            autoComplete="off"
            error={errors.duration?.minutes?.message}
            {...register('duration.minutes')}
          />
        </div>
        <p className="mt-1.5 text-caption text-ink-muted">
          Od polaska do povratka, sa pauzama.
          {trail.estimated_duration_min !== undefined && ` Procena autora je ${formatDuration(trail.estimated_duration_min)}.`}
        </p>
      </fieldset>

      <TextField
        label="Pređena distanca"
        suffix="km"
        inputMode="decimal"
        help={trail.length_km === undefined ? 'Koliko ste stvarno prešli.' : `Koliko ste stvarno prešli. Staza je duga ${formatKm(trail.length_km)} km.`}
        error={errors.distance_km?.message}
        {...required}
        {...register('distance_km')}
      />

      <Controller
        control={control}
        name="weather"
        render={({ field, fieldState }) => (
          <ChoiceGroup<string>
            legend="Vremenski uslovi"
            name={field.name}
            value={field.value}
            onChange={field.onChange}
            inputRef={field.ref}
            options={weatherOptions}
            error={fieldState.error?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="image_url"
        render={({ field, fieldState }) => (
          <ImagePicker
            label="Fotografija"
            alt="Fotografija sa prelaska"
            value={field.value}
            onChange={field.onChange}
            onBusyChange={setUploading}
            withoutPhoto="Prelazak možete sačuvati i bez nje."
            error={fieldState.error?.message}
          />
        )}
      />

      <FormAlert>{formError && `Prelazak nije sačuvan. ${formError}`}</FormAlert>
      <div className="flex flex-col-reverse gap-3 md:flex-row md:justify-end">
        <Button onClick={onCancel}>Odustani</Button>
        <Button type="submit" variant="primary" disabled={isSubmitting} aria-busy={isSubmitting || undefined}>
          {isSubmitting ? 'Čuvamo…' : transit ? 'Sačuvaj izmene' : 'Sačuvaj prelazak'}
        </Button>
      </div>
    </form>
  )
}
