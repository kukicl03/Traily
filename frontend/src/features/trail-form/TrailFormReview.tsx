// "Pregled": everything the trail will say, formatted as on its page. A slip such as 1450 instead
// of 14,5 km, or a summit in the wrong hemisphere, is visible before publishing. Whatever is
// missing or wrong is a button that leads to its field.
import type { ReactNode } from 'react'
import { Check, CircleAlert } from 'lucide-react'
import { tagLabel, seasonLabel, startTimeLabel, trailTypeLabel } from '../../i18n/labels'
import { formatCoordinate, formatDuration, formatInt, formatKm, plural } from '../../lib/format'
import type { MountainRange, TrailTags } from '../../types/api'
import { DifficultyBadge } from '../../components/trail/Difficulty'
import { TrailMedia } from '../../components/trail/TrailCard'
import { useProgress } from './progress'
import { fieldLabel, parseDecimal, parseInteger } from './schema'
import type { OpenField, TrailField, TrailFormValues } from './schema'

const whole = (raw: string) => formatInt(parseInteger(raw)!)

/** Called only for fields without an open question, so the choices and numbers are there. */
const rows: { label: string; fields: TrailField[]; text: (v: TrailFormValues) => string }[] = [
  { label: 'Dužina', fields: ['length_km'], text: (v) => `${formatKm(parseDecimal(v.length_km)!)} km` },
  { label: 'Ukupan uspon', fields: ['total_ascent_m'], text: (v) => `+${whole(v.total_ascent_m)} m` },
  { label: 'Najviša tačka', fields: ['highest_point_m'], text: (v) => `${whole(v.highest_point_m)} m nadmorske visine` },
  {
    label: 'Procenjeno trajanje',
    fields: ['duration.hours', 'duration.minutes'],
    text: (v) => formatDuration(parseInteger(v.duration.hours || '0')! * 60 + parseInteger(v.duration.minutes || '0')!),
  },
  { label: 'Geografska širina', fields: ['peak_latitude'], text: (v) => formatCoordinate(parseDecimal(v.peak_latitude)!, 'lat') },
  { label: 'Geografska dužina', fields: ['peak_longitude'], text: (v) => formatCoordinate(parseDecimal(v.peak_longitude)!, 'lon') },
  { label: 'Preporučena sezona', fields: ['recommended_season'], text: (v) => seasonLabel[v.recommended_season || 'summer'] },
  { label: 'Vreme polaska', fields: ['recommended_start_time'], text: (v) => startTimeLabel[v.recommended_start_time || 'morning'] },
  {
    label: 'Veličina grupe',
    fields: ['group.min', 'group.max'],
    text: (v) => {
      const [min, max] = [parseInteger(v.group.min)!, parseInteger(v.group.max)!]
      return `${min === max ? '' : `${formatInt(min)}–`}${formatInt(max)} ${plural(max, 'osoba', 'osobe', 'osoba')}`
    },
  },
]

export function TrailFormReview({ ranges, onOpenField }: { ranges: MountainRange[]; onOpenField: (field: TrailField) => void }) {
  const { values, open } = useProgress()
  const range = ranges.find((r) => String(r.id) === values.mountain_range_id)
  const ready = !open.some((o) => o.field === 'highest_point_m')

  const gap = ({ field, blank }: OpenField, text = 'Nije uneto') => (
    <button
      type="button"
      onClick={() => onOpenField(field)}
      aria-label={`${blank ? text : 'Proverite unos'}: ${fieldLabel[field]}`}
      className={`inline-flex min-h-11 items-center gap-1.5 text-left font-sans text-small font-semibold tracking-normal underline decoration-current/40 underline-offset-4 transition-colors hover:decoration-current ${
        blank ? 'text-forest' : 'text-danger'
      }`}
    >
      {!blank && <CircleAlert aria-hidden className="size-3.5 shrink-0" />}
      {blank ? text : 'Proverite unos'}
    </button>
  )
  /** The value, or a way to the first of its fields that still needs something. */
  const show = (fields: TrailField[], value: ReactNode, text?: string) => {
    const problem = open.find((o) => fields.includes(o.field))
    return problem ? gap(problem, text) : value
  }

  return (
    <div className="flex flex-col gap-7">
      <div className="grid gap-5 md:grid-cols-[220px_minmax(0,1fr)] md:gap-7">
        <TrailMedia
          trail={{
            id: 0,
            image_url: values.image_url,
            highest_point_m: ready ? parseInteger(values.highest_point_m)! : 0,
            mountain_range: range ?? { id: 0, name: 'Planinski masiv' },
          }}
          className="aspect-[3/2] w-full"
        />
        <div className="min-w-0 self-center">
          <div className="flex flex-wrap items-center gap-x-4 text-caption font-semibold text-ink-muted">
            {range && values.trail_type ? (
              `${range.name}, ${trailTypeLabel[values.trail_type].toLowerCase()}`
            ) : (
              <>
                {show(['mountain_range_id'], range?.name, 'Masiv nije izabran')}
                {show(['trail_type'], values.trail_type && trailTypeLabel[values.trail_type], 'Tip nije izabran')}
              </>
            )}
          </div>
          <div className="display mt-1 text-[30px] leading-[1.08] wrap-break-word text-forest">
            {show(['name'], values.name.trim(), 'Naziv nije unet')}
          </div>
          <div className="mt-2 flex items-center text-small">
            {show(['difficulty'], values.difficulty && <DifficultyBadge value={values.difficulty} />, 'Težina nije izabrana')}
          </div>
        </div>
      </div>

      <div>
        <dl className="grid gap-x-10 md:grid-cols-2">
          {rows.map(({ label, fields, text }) => {
            const filled = !open.some((o) => fields.includes(o.field))
            return (
              <div key={label} className="flex min-h-12 items-center justify-between gap-4 border-t border-line">
                <dt className="text-small text-ink-muted">{label}</dt>
                <dd className="tnum text-right text-small font-bold text-ink">{show(fields, filled && text(values))}</dd>
              </div>
            )
          })}
        </dl>
        <dl>
          <div className="grid items-baseline gap-x-10 gap-y-1 border-t border-line py-3 md:grid-cols-[200px_minmax(0,1fr)]">
            <dt className="text-small text-ink-muted">Potrebna oprema</dt>
            <dd className="min-w-0 text-small wrap-break-word whitespace-pre-line text-ink">
              {show(['equipment'], values.equipment.trim())}
            </dd>
          </div>
          <div className="grid items-baseline gap-x-10 gap-y-1 border-t border-line py-3 md:grid-cols-[200px_minmax(0,1fr)]">
            <dt className="text-small text-ink-muted">Ruta po deonicama</dt>
            <dd className="min-w-0 text-small text-ink">
              <ol className="flex flex-col gap-1.5">
                {values.steps.map((step, i) => (
                  <li key={i} className="grid grid-cols-[20px_minmax(0,1fr)] items-baseline gap-2">
                    <span aria-hidden className="tnum font-bold text-forest">
                      {i + 1}.
                    </span>
                    <span className="wrap-break-word whitespace-pre-line">
                      {step.text.trim() || gap({ field: 'steps', blank: true, message: '' })}
                    </span>
                  </li>
                ))}
              </ol>
            </dd>
          </div>
          <div className="grid items-baseline gap-x-10 gap-y-1 border-t border-line py-3 md:grid-cols-[200px_minmax(0,1fr)]">
            <dt className="text-small text-ink-muted">Na stazi</dt>
            <dd className="text-small">
              <ul className="grid gap-y-1.5 md:grid-cols-2 md:gap-x-6">
                {(Object.keys(tagLabel) as (keyof TrailTags)[]).map((key) => (
                  <li key={key} className={`flex items-center gap-2 ${values.tags[key] ? 'font-bold text-ink' : 'text-ink-muted'}`}>
                    {values.tags[key] && <Check aria-hidden className="size-4 shrink-0 text-forest" />}
                    {tagLabel[key]}
                    {!values.tags[key] && ': nije navedeno'}
                  </li>
                ))}
              </ul>
            </dd>
          </div>
        </dl>
      </div>
    </div>
  )
}
