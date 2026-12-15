// The written part of the trail page: the route in segments, then what to know before setting off.
// The API has no track and no elevation profile, so none is drawn (DESIGN.md, principle 5).
import { Baby, Check, Droplets, House, Milestone, Minus, PawPrint } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { seasonLabel, startTimeLabel, tagLabel } from '../../i18n/labels'
import { formatCoordinate, formatInt, plural } from '../../lib/format'
import type { TrailDetail, TrailTags } from '../../types/api'
import { AltitudeRuler } from '../../components/trail/AltitudeRuler'

const h2 = 'display text-[30px] leading-[1.08] text-forest md:text-[36px]'

export function TrailRoute({ trail }: { trail: TrailDetail }) {
  return (
    <section aria-labelledby="ruta">
      <h2 id="ruta" className={h2}>
        Ruta po deonicama
      </h2>
      <div className="mt-7 grid grid-cols-[minmax(0,1fr)] gap-10 md:grid-cols-[minmax(0,1fr)_200px]">
        {trail.steps.length > 0 ? (
          <ol className="relative flex flex-col gap-7 self-start before:absolute before:top-3 before:bottom-3 before:left-[15px] before:w-px before:bg-forest/25">
            {trail.steps.map((step, i) => (
              <li key={i} className="relative grid grid-cols-[32px_minmax(0,1fr)] gap-4">
                <span className="tnum grid size-8 place-items-center rounded-full bg-forest text-caption font-bold text-paper">
                  {i + 1}
                </span>
                <span className="max-w-[60ch] pt-1 wrap-break-word">{step}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-ink-muted">Autor nije opisao deonice ove staze.</p>
        )}
        <AltitudeRuler highestPointM={trail.highest_point_m} totalAscentM={trail.total_ascent_m} />
      </div>
    </section>
  )
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="border-t border-line pt-3">
      <dt className="text-caption text-ink-muted">{label}</dt>
      <dd className="tnum mt-0.5 font-bold text-ink">{children}</dd>
    </div>
  )
}

export function TrailPreparation({ trail }: { trail: TrailDetail }) {
  const { group_size_min: min, group_size_max: max } = trail
  return (
    <section aria-labelledby="priprema">
      <h2 id="priprema" className={h2}>
        Pre polaska
      </h2>
      <div className="mt-6">
        <h3 className="text-caption font-bold text-forest">Potrebna oprema</h3>
        <p className="mt-1.5 max-w-[60ch] text-lead wrap-break-word whitespace-pre-line">
          {trail.equipment.trim() || 'Autor nije naveo potrebnu opremu.'}
        </p>
      </div>
      <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-5">
        <Fact label="Preporučena sezona">{seasonLabel[trail.recommended_season]}</Fact>
        <Fact label="Polazak">{startTimeLabel[trail.recommended_start_time]}</Fact>
        <Fact label="Veličina grupe">
          {min === max ? formatInt(min) : `${formatInt(min)}–${formatInt(max)}`} {plural(max, 'osoba', 'osobe', 'osoba')}
        </Fact>
        <Fact label="Koordinate vrha">
          {formatCoordinate(trail.peak_latitude, 'lat')}
          <br />
          {formatCoordinate(trail.peak_longitude, 'lon')}
        </Fact>
      </dl>
    </section>
  )
}

const tagIcon: Record<keyof TrailTags, LucideIcon> = {
  is_marked: Milestone,
  has_water_source: Droplets,
  has_mountain_hut: House,
  kid_friendly: Baby,
  pets_allowed: PawPrint,
}

/**
 * All five marks, also the ones the author left out: a missing spring matters as much as a listed
 * one. The API stores an unset mark as `false`, so the words say "nije navedeno", not "nema".
 */
export function TrailMarks({ tags }: { tags: TrailTags }) {
  return (
    <section aria-labelledby="oznake">
      <h2 id="oznake" className="display text-h3 text-forest">
        Na stazi
      </h2>
      <dl className="mt-3 divide-y divide-line border-y border-line">
        {(Object.keys(tagLabel) as (keyof TrailTags)[]).map((key) => {
          const Icon = tagIcon[key]
          const State = tags[key] ? Check : Minus
          return (
            <div key={key} className={`flex items-center justify-between gap-4 py-2.5 ${tags[key] ? '' : 'text-ink-muted'}`}>
              <dt className="flex items-center gap-3">
                <Icon aria-hidden className={`size-5 ${tags[key] ? 'text-forest' : ''}`} />
                {tagLabel[key]}
              </dt>
              <dd className={`flex items-center gap-1.5 text-small ${tags[key] ? 'font-bold text-forest' : ''}`}>
                <State aria-hidden className="size-4" />
                {tags[key] ? 'Da' : 'Nije navedeno'}
              </dd>
            </div>
          )
        })}
      </dl>
    </section>
  )
}
