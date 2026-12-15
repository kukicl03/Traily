import { memo, useId, useState } from 'react'
import type { FormEvent } from 'react'
import { CircleAlert, CircleCheck, Cloud, CloudFog, CloudRain, CloudSnow, ImagePlus, Sun } from 'lucide-react'
import type { TransitWeather } from '../../types/api'
import { transitWeatherLabel } from '../../i18n/labels'
import { featuredTrail, transitPhoto } from '../mockData'
import { Button } from '../../components/ui/Button'
import { ChoiceGroup, TextField } from '../../components/ui/Field'
import { SectionHeading } from '../../components/ui/SectionHeading'

/** Same limit as the backend default TRANSIT_MAX_DURATION_MIN (API.md section 7). */
const MAX_DURATION_MIN = 10080

const weatherIcons: Record<TransitWeather, typeof Sun> = { sunny: Sun, cloudy: Cloud, rain: CloudRain, snow: CloudSnow, fog: CloudFog }

const today = () => new Date().toISOString().slice(0, 10)

interface FormState {
  date: string
  hours: string
  minutes: string
  distance_km: string
  weather: TransitWeather | ''
}

type Errors = Partial<Record<keyof FormState | 'duration', string>>

function validate(f: FormState): Errors {
  const e: Errors = {}
  if (!f.date) e.date = 'Unesite datum prelaska.'
  else if (f.date > today()) e.date = 'Datum prelaska ne može biti u budućnosti.'
  const h = Number(f.hours || 0)
  const m = Number(f.minutes || 0)
  if (!Number.isInteger(h) || h < 0 || !Number.isInteger(m) || m < 0 || m > 59) e.duration = 'Unesite sate i minute kao cele brojeve (minuti 0–59).'
  else if (h * 60 + m <= 0) e.duration = 'Trajanje mora biti duže od nule.'
  else if (h * 60 + m > MAX_DURATION_MIN) e.duration = 'Prelazak može trajati najviše 7 dana.'
  const d = Number(f.distance_km.replace(',', '.'))
  if (!f.distance_km) e.distance_km = 'Unesite pređenu distancu.'
  else if (!Number.isFinite(d) || d <= 0) e.distance_km = 'Distanca mora biti broj veći od nule.'
  if (!f.weather) e.weather = 'Izaberite vremenske uslove.'
  return e
}

const initial: FormState = { date: '', hours: '', minutes: '', distance_km: '', weather: '' }

/** Memoized: it takes no props, so filter changes in App do not re-render it. */
export const TransitFormSection = memo(function TransitFormSection() {
  const [form, setForm] = useState<FormState>(initial)
  const [errors, setErrors] = useState<Errors>({})
  const [saved, setSaved] = useState(false)
  const [fileName, setFileName] = useState<string | null>(null)
  const fileId = useId()

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => {
    setForm((f) => ({ ...f, [k]: v }))
    setSaved(false)
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    const found = validate(form)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      // Focus the first field with an error, in document order.
      const formEl = e.currentTarget as HTMLFormElement
      const order: [keyof Errors, string][] = [
        ['date', '[name=date]'],
        ['distance_km', '[name=distance_km]'],
        ['duration', '[name=hours]'],
        ['weather', '[name=vreme]'],
      ]
      const hit = order.find(([k]) => found[k])
      if (hit) formEl.querySelector<HTMLElement>(hit[1])?.focus()
      return
    }
    // Prototype: nothing is sent. The real form POSTs /trails/{id}/transits with
    // duration_minutes = hours * 60 + minutes.
    setSaved(true)
    setForm(initial)
  }

  return (
    <section id="prelasci" aria-labelledby="prelazak-naslov" className="py-16 md:py-24">
      <div className="wrap grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-20">
        <figure className="relative hidden lg:block">
          <img
            src={transitPhoto.src}
            alt={transitPhoto.alt}
            width={1280}
            height={853}
            loading="lazy"
            className="sticky top-28 aspect-[4/5] w-full rounded-tag object-cover"
          />
        </figure>

        <div>
          <SectionHeading id="prelazak-naslov">Zabeležite prelazak</SectionHeading>
          <p className="mt-3 text-lead text-ink-muted">
            Vaše vreme ulazi u listu prelazaka staze „{featuredTrail.name}“, a najbrži prelazak
            postaje rekord.
          </p>

          <form noValidate onSubmit={onSubmit} className="mt-8 flex flex-col gap-6" aria-describedby="obavezna-polja">
            <p id="obavezna-polja" className="text-caption text-ink-muted">
              Sva polja su obavezna osim fotografije.
            </p>

            <div className="grid gap-6 md:grid-cols-2">
              <TextField
                label="Datum prelaska"
                type="date"
                name="date"
                max={today()}
                value={form.date}
                error={errors.date}
                onChange={(e) => set('date', e.target.value)}
              />
              <TextField
                label="Pređena distanca"
                name="distance_km"
                autoComplete="off"
                inputMode="decimal"
                suffix="km"
                value={form.distance_km}
                error={errors.distance_km}
                onChange={(e) => set('distance_km', e.target.value)}
              />
            </div>

            <fieldset aria-describedby={errors.duration ? 'trajanje-greska' : 'trajanje-pomoc'}>
              <legend className="text-caption font-bold text-ink">Vreme prelaska</legend>
              <div className="mt-1.5 grid grid-cols-2 gap-3 md:max-w-[340px]">
                <TextField
                  label="Sati"
                  name="hours"
                  autoComplete="off"
                  inputMode="numeric"
                  suffix="h"
                  value={form.hours}
                  aria-invalid={errors.duration ? true : undefined}
                  onChange={(e) => set('hours', e.target.value)}
                />
                <TextField
                  label="Minuti"
                  name="minutes"
                  autoComplete="off"
                  inputMode="numeric"
                  suffix="min"
                  value={form.minutes}
                  aria-invalid={errors.duration ? true : undefined}
                  onChange={(e) => set('minutes', e.target.value)}
                />
              </div>
              {errors.duration ? (
                <p id="trajanje-greska" className="mt-1.5 flex items-start gap-1.5 text-caption text-danger">
                  <CircleAlert aria-hidden className="mt-0.5 size-3.5 shrink-0" />
                  {errors.duration}
                </p>
              ) : (
                <p id="trajanje-pomoc" className="mt-1.5 text-caption text-ink-muted">
                  Od polaska do povratka, sa pauzama. Na primer 4 h i 12 min.
                </p>
              )}
            </fieldset>

            <ChoiceGroup<TransitWeather | ''>
              legend="Vremenski uslovi"
              name="vreme"
              value={form.weather}
              error={errors.weather}
              onChange={(v) => set('weather', v)}
              options={(Object.keys(transitWeatherLabel) as TransitWeather[]).map((w) => {
                const Icon = weatherIcons[w]
                return { value: w, label: transitWeatherLabel[w], icon: <Icon aria-hidden className="size-4" /> }
              })}
            />

            <div className="flex flex-col gap-1.5">
              <p id={`${fileId}-label`} className="text-caption font-bold">
                Fotografija sa staze <span className="font-normal text-ink-muted">(opciono)</span>
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-pill border border-forest/40 px-4 font-semibold text-forest transition-colors hover:border-forest hover:bg-stone/60 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-forest">
                  <ImagePlus aria-hidden className="size-4" />
                  Izaberi fotografiju
                  <input
                    id={fileId}
                    type="file"
                    name="image"
                    accept="image/jpeg,image/png,image/webp"
                    aria-labelledby={`${fileId}-label`}
                    aria-describedby={`${fileId}-name ${fileId}-help`}
                    className="sr-only"
                    onChange={(e) => setFileName(e.target.files?.[0]?.name ?? null)}
                  />
                </label>
                <span id={`${fileId}-name`} className="min-w-0 truncate text-caption text-ink-muted">
                  {fileName ?? 'Fotografija nije izabrana'}
                </span>
              </div>
              <p id={`${fileId}-help`} className="text-caption text-ink-muted">
                JPG, PNG ili WebP, najviše 5 MB.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t border-line pt-6">
              <Button type="submit" variant="primary">
                Sačuvaj prelazak
              </Button>
              <Button
                variant="tertiary"
                onClick={() => {
                  setForm(initial)
                  setErrors({})
                  setSaved(false)
                  setFileName(null)
                }}
              >
                Očisti formu
              </Button>
            </div>

            <div role="status" aria-live="polite">
              {saved && (
                <p className="flex items-start gap-2 rounded-ui bg-success-bg px-4 py-3 text-success">
                  <CircleCheck aria-hidden className="mt-0.5 size-5 shrink-0" />
                  <span>
                    <span className="font-bold">Prelazak je sačuvan.</span> U prototipu se podaci ne šalju serveru.
                  </span>
                </p>
              )}
            </div>
          </form>
        </div>
      </div>
    </section>
  )
})
