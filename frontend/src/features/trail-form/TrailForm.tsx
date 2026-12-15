// One form for a new trail and for editing (SPEC §3.3). A single page in seven numbered sections:
// an author can work in any order, see everything at once and is never locked into steps. The list
// on the left (≥ 1024) and the bar at the bottom say what is still missing.
import { useEffect, useState } from 'react'
import type { ClipboardEvent, KeyboardEvent, MouseEvent, ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Check, CircleAlert } from 'lucide-react'
import { Controller, FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from 'react-router'
import { isApiError } from '../../api/errors'
import { paths } from '../../app/paths'
import { useAuth } from '../../auth/useAuth'
import { errorMessage } from '../../i18n/errors'
import { difficultyLabel, seasonLabel, startTimeLabel, tagLabel, trailTypeLabel } from '../../i18n/labels'
import { plural } from '../../lib/format'
import type { TrailDetail, TrailInput, TrailTags } from '../../types/api'
import { FormAlert } from '../../components/feedback/SuccessStatus'
import { AltitudeRuler } from '../../components/trail/AltitudeRuler'
import { DifficultyShape } from '../../components/trail/Difficulty'
import { Button, ButtonLinkTo } from '../../components/ui/Button'
import { ConfirmDialog } from '../../components/ui/Dialog'
import { Checkbox, ChoiceGroup, SelectField, TextAreaField, TextField } from '../../components/ui/Field'
import { useSaveTrail } from '../trails/mutations'
import { mountainRangesQuery } from '../trails/queries'
import { ImagePicker } from '../uploads/ImagePicker'
import { sectionOrder, sectionState, sections, useCurrentSection, useProgress, useTrailForm } from './progress'
import type { SectionInfo } from './progress'
import {
  DIFFICULTIES,
  FIELD_ORDER,
  NAME_MAX,
  SEASONS,
  START_TIMES,
  TRAIL_TYPES,
  emptyTrailForm,
  fieldLabel,
  openFields,
  parseCoordinatePair,
  parseInteger,
  serverFields,
  toFormValues,
  trailFormSchema,
} from './schema'
import type { OpenField, TrailField, TrailFormValues } from './schema'
import { StepsField } from './StepsField'
import { TrailFormReview } from './TrailFormReview'
import { draftKey, readDraft, useUnsavedGuard } from '../../lib/useUnsavedGuard'

const two = 'grid gap-5 md:grid-cols-2'
const options = <T extends string>(values: readonly T[], label: Record<T, string>) =>
  values.map((value) => ({ value, label: label[value] }))

const tick = 'grid size-7 shrink-0 place-items-center rounded-full bg-forest text-paper'

/** Phones and tablets have no list of sections, so the checkmark stands by the heading. */
function SectionDone({ info }: { info: SectionInfo }) {
  const { values, open } = useProgress()
  const { done, note } = sectionState(info, values, open)
  if (!done) return null
  return (
    <span className={`${tick} lg:hidden`}>
      <Check aria-hidden strokeWidth={3} className="size-4" />
      <span className="sr-only">{note}</span>
    </span>
  )
}

function Section({ info, lead, children }: { info: SectionInfo; lead?: ReactNode; children: ReactNode }) {
  return (
    <section id={info.id} aria-labelledby={`${info.id}-naslov`} className="border-t border-line pt-7 pb-10 first-of-type:border-t-0 first-of-type:pt-0 md:pt-8 md:pb-12">
      <div className="flex items-center justify-between gap-4">
        <h2 id={`${info.id}-naslov`} tabIndex={-1} className="display text-[28px] leading-[1.08] text-forest focus:outline-none md:text-[34px]">
          {info.title}
        </h2>
        <SectionDone info={info} />
      </div>
      {lead && <p className="mt-2 max-w-[60ch] text-ink-muted">{lead}</p>}
      <div className="mt-5 flex flex-col gap-5">{children}</div>
    </section>
  )
}

/** Contents of the page: where you are, what is finished and what each section still needs. */
function SectionList() {
  const { values, open } = useProgress()
  const current = useCurrentSection()
  const {
    formState: { submitCount },
  } = useTrailForm()

  const jump = (e: MouseEvent, id: string) => {
    e.preventDefault() // no history entry per section
    document.getElementById(id)?.scrollIntoView({ block: 'start' })
    document.getElementById(`${id}-naslov`)?.focus({ preventScroll: true })
  }

  return (
    <nav aria-label="Odeljci obrasca" className="sticky top-[108px] -ml-3 hidden self-start lg:block">
      <ol className="flex flex-col gap-0.5">
        {sectionOrder.map((info, i) => {
          const { id, title } = info
          const { done, note } = sectionState(info, values, open)
          const here = id === current
          const overdue = submitCount > 0 && open.some((o) => info.fields.includes(o.field))
          return (
            <li key={id}>
              <a
                href={`#${id}`}
                onClick={(e) => jump(e, id)}
                aria-current={here ? 'location' : undefined}
                className={`relative grid min-h-12 grid-cols-[28px_minmax(0,1fr)] items-center gap-3 rounded-ui px-3 py-1.5 text-small transition-colors before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-full ${
                  here ? 'bg-stone before:bg-forest' : 'hover:bg-stone/60'
                }`}
              >
                {done ? (
                  <span aria-hidden className={tick}>
                    <Check strokeWidth={3} className="size-4" />
                  </span>
                ) : (
                  <span
                    aria-hidden
                    className={`tnum grid size-7 place-items-center rounded-full border text-caption font-bold text-forest ${
                      here ? 'border-forest bg-paper' : 'border-forest/40'
                    }`}
                  >
                    {i + 1}
                  </span>
                )}
                <span className="min-w-0">
                  <span className={`font-semibold ${here ? 'text-forest' : 'text-ink'}`}>{title}</span>
                  {note && (
                    <span className={`tnum block text-caption ${overdue ? 'font-bold text-danger' : 'text-ink-muted'}`}>{note}</span>
                  )}
                </span>
              </a>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

/** A field reached with Tab may lie under the sticky bar, which browsers do not know about. */
function keepAboveBar(e: KeyboardEvent<HTMLFormElement>) {
  const bar = e.currentTarget.querySelector('[data-action-bar]')
  if (e.key !== 'Tab' || !(e.target instanceof Element) || !bar || bar.contains(e.target)) return
  // 8: a chip's outline reaches past its (visually hidden) radio button.
  const field = e.target.closest('label') ?? e.target
  if (field.getBoundingClientRect().bottom + 8 > bar.getBoundingClientRect().top) field.scrollIntoView({ block: 'center' })
}

/** The trail's scale drawn while typing: the summit's height is one thing, the metres climbed another. */
function LiveRuler() {
  const { values, open } = useProgress()
  const ready = !open.some((o) => o.field === 'highest_point_m' || o.field === 'total_ascent_m')
  if (!ready)
    return (
      <p className="max-w-[36ch] self-start border-l-2 border-forest/25 pl-4 text-small text-ink-muted">
        Kad unesete uspon i najvišu tačku, ovde će se pojaviti visinska skala kakvu vide planinari.
      </p>
    )
  return (
    <AltitudeRuler highestPointM={parseInteger(values.highest_point_m)!} totalAscentM={parseInteger(values.total_ascent_m)!} />
  )
}

/** "Još 3 polja za unos", "1 polje treba ispraviti", or both. */
function openSummary(open: OpenField[]): string {
  const blank = open.filter((o) => o.blank).length
  const wrong = open.length - blank
  const fields = (n: number) => `${n} ${plural(n, 'polje', 'polja', 'polja')}`
  if (wrong === 0) return `Još ${fields(blank)} za unos`
  return blank === 0 ? `${fields(wrong)} treba ispraviti` : `Još ${fields(blank)} za unos, ${wrong} za ispravku`
}

function ActionBar({ cancelTo, submitLabel, pendingLabel, pending, error, onOpenField }: {
  cancelTo: string
  submitLabel: string
  pendingLabel: string
  pending: boolean
  error: string | null
  onOpenField: (field: TrailField) => void
}) {
  const { open } = useProgress()
  const {
    formState: { submitCount },
  } = useTrailForm()
  const refused = submitCount > 0 && open.length > 0
  return (
    // In a very low window (a phone on its side) the bar stays at the end of the form.
    <div
      data-action-bar
      className="sticky bottom-[calc(56px+env(safe-area-inset-bottom))] z-20 -mx-4 border-t border-line bg-paper px-4 py-2.5 md:bottom-0 md:mx-0 md:px-0 md:py-4 [@media(max-height:480px)]:static"
    >
      <FormAlert className="mb-3">{error}</FormAlert>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <div className="tnum min-w-0 flex-1 basis-[92px] text-small text-ink-muted">
          {open.length === 0 ? (
            <p>Sve je popunjeno.</p>
          ) : (
            <button
              type="button"
              onClick={() => onOpenField(open[0].field)}
              className={`flex min-h-11 items-center gap-2 text-left leading-[1.3] underline decoration-current/40 underline-offset-4 transition-colors hover:decoration-current ${
                refused ? 'font-bold text-danger' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {refused && <CircleAlert aria-hidden className="size-4 shrink-0" />}
              <span>
                <span className="hidden md:inline">{openSummary(open)}</span>
                <span className="md:hidden">
                  Još {open.length} {plural(open.length, 'polje', 'polja', 'polja')}
                </span>
                <span className="sr-only">. Idi na: {fieldLabel[open[0].field]}</span>
              </span>
            </button>
          )}
        </div>
        <div className="flex items-center gap-1 md:gap-3">
          <ButtonLinkTo to={cancelTo} variant="tertiary">
            Odustani
          </ButtonLinkTo>
          <Button type="submit" variant="primary" disabled={pending} aria-busy={pending || undefined}>
            {pending ? pendingLabel : submitLabel}
          </Button>
        </div>
      </div>
    </div>
  )
}

/** `trail` is the one being edited; without it the form creates a new trail. */
export function TrailForm({ trail, userId }: { trail?: TrailDetail; userId: number }) {
  const navigate = useNavigate()
  const { loggingOut } = useAuth()
  const ranges = useQuery(mountainRangesQuery)
  const save = useSaveTrail(trail)
  const [formError, setFormError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  /** Spoken after a refused attempt; the errors themselves are beside the fields. */
  const [spoken, setSpoken] = useState('')
  const draftId = draftKey(userId, trail?.id)
  const [draft] = useState(() => readDraft<TrailFormValues>(draftId))
  const [restored, setRestored] = useState(draft !== null)

  const form = useForm<TrailFormValues, unknown, TrailInput>({
    resolver: zodResolver(trailFormSchema) as never,
    defaultValues: trail ? toFormValues(trail) : emptyTrailForm,
    mode: 'onTouched',
    shouldFocusError: false, // it follows registration order; `openField` follows the page
  })
  const {
    register,
    control,
    handleSubmit,
    getValues,
    setValue,
    setError,
    setFocus,
    reset,
    trigger,
    formState: { errors, isDirty, isSubmitting },
  } = form

  useEffect(() => {
    if (draft) reset(draft, { keepDefaultValues: true })
  }, [draft, reset])

  const guard = useUnsavedGuard({ dirty: isDirty, draft: draftId, getValues, loggingOut })

  const openField = (field: TrailField) => {
    if (field === 'image_url') {
      document.getElementById(sections.extras.id)?.scrollIntoView({ block: 'start' })
      document.querySelector<HTMLInputElement>(`#${sections.extras.id} input[type=file]`)?.focus({ preventScroll: true })
      return
    }
    if (field === 'steps') setFocus(`steps.${Math.max(0, getValues('steps').findIndex((s) => s.text.trim() === ''))}.text`)
    else setFocus(field)
    // The sticky header and the bar at the bottom would cover a field at the very edge.
    document.activeElement?.scrollIntoView({ block: 'center' })
  }

  const onSubmit = handleSubmit(
    async (input) => {
      setFormError(uploading ? 'Sačekajte da se fotografija otpremi, pa pokušajte ponovo.' : null)
      if (uploading) return
      try {
        const saved = await save.mutateAsync(input)
        guard.release()
        // `replace`: Back should not reopen a form that has already been sent.
        await navigate(paths.trail(saved.id), {
          replace: true,
          state: { notice: trail ? 'Izmene su sačuvane.' : 'Staza je objavljena.' },
        })
      } catch (error) {
        const rejected = isApiError(error) && error.code === 'VALIDATION_ERROR' ? Object.keys(error.fields) : []
        const known = rejected.flatMap((name) => serverFields[name] ?? [])
        for (const { field, message } of known) setError(field, { type: 'server', message })
        const first = FIELD_ORDER.find((field) => known.some((k) => k.field === field))
        if (first) openField(first)
        if (isApiError(error) && error.code === 'FORBIDDEN')
          setFormError(trail ? 'Samo autor staze može da je menja.' : 'Samo autori mogu da objave stazu.')
        else if (isApiError(error) && error.code === 'NOT_FOUND') setFormError('Ova staza više ne postoji, pa izmene nisu sačuvane.')
        else setFormError(errorMessage(error))
      }
    },
    () => {
      setFormError(null)
      const open = openFields(getValues())
      if (open.length === 0) return
      const done = trail ? 'Izmene nisu sačuvane.' : 'Staza nije objavljena.'
      setSpoken(`${done} ${openSummary(open)}: ${open.map((o) => fieldLabel[o.field]).join(', ')}.`)
      openField(open[0].field)
    },
  )

  const required = { 'aria-required': true, autoComplete: 'off' } as const
  const numeric = { ...required, inputMode: 'decimal' } as const
  const whole = { ...required, inputMode: 'numeric' } as const

  /** Radio chips of one enum field. */
  const choice = <N extends 'trail_type' | 'difficulty' | 'recommended_season' | 'recommended_start_time'>(
    name: N,
    legend: string,
    items: { value: string; label: string; icon?: ReactNode }[],
  ) => (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <ChoiceGroup<string>
          legend={legend}
          name={field.name}
          value={field.value}
          onChange={field.onChange}
          inputRef={field.ref}
          options={items}
          error={fieldState.error?.message}
        />
      )}
    />
  )

  const pasteCoordinates = (e: ClipboardEvent) => {
    const pair = parseCoordinatePair(e.clipboardData.getData('text'))
    if (!pair) return
    e.preventDefault()
    setValue('peak_latitude', pair.latitude, { shouldDirty: true, shouldValidate: true })
    setValue('peak_longitude', pair.longitude, { shouldDirty: true, shouldValidate: true })
  }

  return (
    <FormProvider {...form}>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-16 lg:grid-cols-[220px_minmax(0,720px)]">
        <SectionList />
        <form
          noValidate
          onSubmit={(e) => {
            // Enter in a field must not send the trail a second time.
            if (isSubmitting) e.preventDefault()
            else void onSubmit(e)
          }}
          aria-label={trail ? 'Izmena staze' : 'Nova staza'}
          onKeyUp={keepAboveBar}
          className="min-w-0"
        >
          <p role="status" className="sr-only">
            {spoken}
          </p>
          {restored && (
            <div role="status" className="mb-8 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-ui bg-success-bg px-4 py-2 text-small text-success">
              <p className="font-semibold">Vratili smo unos koji niste sačuvali pre nego što je sesija istekla.</p>
              <Button
                variant="tertiary"
                onClick={() => {
                  guard.discard()
                  reset()
                  setRestored(false)
                }}
              >
                Odbaci unos
              </Button>
            </div>
          )}

          <Section info={sections.basics} lead="Sva polja su obavezna, osim onih sa oznakom „opciono“.">
            <TextField
              label="Naziv staze"
              help="Navedite vrh ili cilj i polazište, npr. „Uspon na Midžor sa Babinog zuba“."
              maxLength={NAME_MAX}
              error={errors.name?.message}
              {...required}
              {...register('name')}
            />
            <Controller
              control={control}
              name="mountain_range_id"
              render={({ field, fieldState }) => (
                <div className="md:max-w-[calc(50%-10px)]">
                  <SelectField
                    label="Planinski masiv"
                    aria-required
                    error={fieldState.error?.message}
                    help={ranges.isPending ? 'Učitavamo masive…' : undefined}
                    options={[
                      { value: '', label: 'Izaberite masiv' },
                      ...(ranges.data ?? (trail ? [trail.mountain_range] : [])).map((r) => ({ value: String(r.id), label: r.name })),
                    ]}
                    {...field}
                  />
                  {ranges.isError && (
                    <p role="alert" className="mt-1.5 text-caption text-danger">
                      Lista masiva nije učitana.{' '}
                      <button type="button" className="min-h-6 font-bold underline underline-offset-4" onClick={() => void ranges.refetch()}>
                        Pokušaj ponovo
                      </button>
                    </p>
                  )}
                </div>
              )}
            />
            {choice('trail_type', 'Tip staze', options(TRAIL_TYPES, trailTypeLabel))}
            {choice(
              'difficulty',
              'Težina',
              DIFFICULTIES.map((value) => ({ value, label: difficultyLabel[value], icon: <DifficultyShape value={value} /> })),
            )}
          </Section>

          <Section info={sections.figures}>
            <div className={two}>
              <TextField label="Dužina" suffix="km" help="Cela tura, sa povratkom ako se vraća istim putem." error={errors.length_km?.message} {...numeric} {...register('length_km')} />
              <TextField
                label="Ukupan uspon"
                suffix="m"
                help="Zbir svih metara koje pređete uzbrdo, a ne visina vrha."
                error={errors.total_ascent_m?.message}
                {...whole}
                {...register('total_ascent_m')}
              />
            </div>
            <fieldset>
              <legend className="mb-1.5 text-caption font-bold text-ink">Procenjeno trajanje</legend>
              <div className="grid grid-cols-2 gap-5 md:max-w-[calc(50%-10px)]">
                <TextField label="Sati" suffix="h" error={errors.duration?.hours?.message} {...whole} {...register('duration.hours')} />
                <TextField
                  label="Minuti"
                  suffix="min"
                  optional
                  autoComplete="off"
                  inputMode="numeric"
                  error={errors.duration?.minutes?.message}
                  {...register('duration.minutes', { onChange: () => errors.duration?.hours && void trigger('duration.hours') })}
                />
              </div>
            </fieldset>
          </Section>

          <Section info={sections.summit} lead="Za ovu tačku prikazujemo prognozu, pa proverite koordinate.">
            <div className="grid gap-x-10 gap-y-8 md:grid-cols-[minmax(0,1fr)_220px]">
              <div className="flex flex-col gap-5">
                <TextField
                  label="Nadmorska visina najviše tačke"
                  suffix="m"
                  help="Visina iznad mora, npr. 2.169 za Midžor."
                  error={errors.highest_point_m?.message}
                  {...whole}
                  {...register('highest_point_m')}
                />
                <TextField
                  label="Geografska širina"
                  suffix="°"
                  help="Decimalni stepeni, npr. 43,3958. Sever je pozitivan."
                  error={errors.peak_latitude?.message}
                  {...numeric}
                  inputMode="text"
                  onPaste={pasteCoordinates}
                  {...register('peak_latitude')}
                />
                <TextField
                  label="Geografska dužina"
                  suffix="°"
                  help="Npr. 22,6772. Istok je pozitivan. Par kopiran sa mape popunjava oba polja."
                  error={errors.peak_longitude?.message}
                  {...numeric}
                  inputMode="text"
                  onPaste={pasteCoordinates}
                  {...register('peak_longitude')}
                />
              </div>
              <LiveRuler />
            </div>
          </Section>

          <Section info={sections.planning}>
            {choice('recommended_season', 'Preporučena sezona', options(SEASONS, seasonLabel))}
            {choice('recommended_start_time', 'Preporučeno vreme polaska', options(START_TIMES, startTimeLabel))}
            <fieldset>
              <legend className="mb-1.5 text-caption font-bold text-ink">Preporučena veličina grupe</legend>
              <div className="grid grid-cols-2 gap-5 md:max-w-[calc(50%-10px)]">
                <TextField
                  label="Od (osoba)"
                  error={errors.group?.min?.message}
                  {...whole}
                  {...register('group.min', { onChange: () => errors.group?.max && void trigger('group.max') })}
                />
                <TextField label="Do (osoba)" error={errors.group?.max?.message} {...whole} {...register('group.max')} />
              </div>
            </fieldset>
            <TextAreaField
              label="Potrebna oprema"
              help="Šta je neophodno, npr. planinarske cipele, dva litra vode, jakna za vetar."
              rows={3}
              className="field-sizing-content min-h-25"
              error={errors.equipment?.message}
              aria-required
              {...register('equipment')}
            />
          </Section>

          <Section info={sections.route} lead="Opišite stazu redom kojim se hoda. Jedna deonica je deo puta između dva prepoznatljiva mesta.">
            <StepsField />
          </Section>

          <Section info={sections.extras}>
            <Controller
              control={control}
              name="image_url"
              render={({ field, fieldState }) => (
                <ImagePicker
                  label="Fotografija staze"
                  value={field.value}
                  onChange={field.onChange}
                  onBusyChange={setUploading}
                  error={fieldState.error?.message}
                  withoutPhoto="Stazu možete objaviti i bez nje."
                />
              )}
            />
            <fieldset>
              <legend className="text-caption font-bold text-ink">
                Šta postoji na stazi <span className="font-normal text-ink-muted">(opciono)</span>
              </legend>
              <div className="mt-1 grid md:grid-cols-2 md:gap-x-5">
                {(Object.keys(tagLabel) as (keyof TrailTags)[]).map((key) => (
                  <Checkbox key={key} label={tagLabel[key]} {...register(`tags.${key}`)} />
                ))}
              </div>
              <p className="mt-1 text-caption text-ink-muted">Neoznačeno se planinarima prikazuje kao „nije navedeno“.</p>
            </fieldset>
          </Section>

          <Section info={sections.review} lead={trail ? 'Ovako će staza izgledati posle čuvanja.' : 'Ovako će planinari videti vašu stazu.'}>
            <TrailFormReview ranges={ranges.data ?? (trail ? [trail.mountain_range] : [])} onOpenField={openField} />
          </Section>

          <ActionBar
            cancelTo={trail ? paths.trail(trail.id) : paths.myTrails}
            submitLabel={trail ? 'Sačuvaj izmene' : 'Objavi stazu'}
            pendingLabel={trail ? 'Čuvamo…' : 'Objavljujemo…'}
            pending={isSubmitting}
            error={formError}
            onOpenField={openField}
          />
        </form>
      </div>

      <ConfirmDialog
        open={guard.asking}
        onClose={guard.stay}
        onConfirm={guard.leave}
        title="Napuštate obrazac?"
        description={trail ? 'Izmene koje niste sačuvali biće izgubljene.' : 'Staza nije objavljena, a uneti podaci biće izgubljeni.'}
        confirmLabel="Napusti bez čuvanja"
        cancelLabel="Nastavi unos"
      />
    </FormProvider>
  )
}
