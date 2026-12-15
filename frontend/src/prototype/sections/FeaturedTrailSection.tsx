import { memo, useState } from 'react'
import { Check, Heart, Pencil, Star, Trophy } from 'lucide-react'
import type { TrailTags, WeatherStatus } from '../../types/api'
import { seasonLabel, startTimeLabel, tagLabel, trailTypeLabel } from '../../i18n/labels'
import { formatDate, formatDuration, formatInt, formatKm, plural } from '../../lib/format'
import { featuredRecord, featuredTransitCount, featuredTrail as trail, weatherByStatus } from '../mockData'
import { AltitudeRuler } from '../../components/trail/AltitudeRuler'
import { DifficultyBadge } from '../../components/trail/Difficulty'
import { TrailStats } from '../../components/trail/TrailStats'
import { WeatherPanel } from '../../components/weather/WeatherPanel'
import { Button, ButtonLink } from '../../components/ui/Button'
import { ContourField } from '../../components/ui/ContourField'

function RatingInput({ value, onChange }: { value: number | null; onChange: (v: number) => void }) {
  return (
    <fieldset>
      <legend className="text-caption font-bold text-paper/80">Vaša ocena</legend>
      <div className="mt-1 flex">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="grid size-11 cursor-pointer place-items-center rounded-pill has-focus-visible:outline-2 has-focus-visible:outline-lime">
            <input type="radio" name="ocena" value={n} checked={value === n} onChange={() => onChange(n)} className="sr-only" />
            <Star
              aria-hidden
              className={`size-6 transition-colors ${value !== null && n <= value ? 'fill-lime text-lime' : 'text-paper/50 hover:text-paper'}`}
            />
            <span className="sr-only">
              {n} {plural(n, 'zvezdica', 'zvezdice', 'zvezdica')}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** Memoized: it takes no props, so filter changes in App do not re-render it. */
export const FeaturedTrailSection = memo(function FeaturedTrailSection() {
  const [status, setStatus] = useState<WeatherStatus>('live')
  const [favorite, setFavorite] = useState(trail.is_favorite)
  const [following, setFollowing] = useState(trail.is_following)
  const [rating, setRating] = useState<number | null>(trail.my_rating)
  const activeTags = (Object.keys(trail.tags) as (keyof TrailTags)[]).filter((k) => trail.tags[k])

  return (
    <section
      id={`staza-${trail.id}`}
      aria-labelledby="izdvojena-naslov"
      className="relative isolate overflow-hidden bg-forest py-16 text-paper md:py-24"
    >
      <ContourField
        seed={trail.id}
        levels={20}
        stroke="var(--color-lime)"
        opacity={0.16}
        className="absolute -top-24 -right-64 -z-10 h-[760px] w-[1240px]"
      />
      <div className="wrap">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16">
          <div>
            <p className="text-caption font-bold text-lime">Izdvojena staza</p>
            <h2 id="izdvojena-naslov" className="display mt-3 max-w-[820px] text-[40px] leading-[1.02] text-paper md:text-[64px]">
              {trail.name}
            </h2>
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-paper/80">
              <DifficultyBadge value={trail.difficulty} onDark />
              <span>
                {trail.mountain_range.name}, {trailTypeLabel[trail.trail_type].toLowerCase()}
              </span>
              <span>
                Autor{' '}
                <a href="#autori" className="font-semibold text-paper underline decoration-paper/40 underline-offset-4 hover:decoration-lime">
                  {trail.author.first_name} {trail.author.last_name}
                </a>
                , ažurirano {formatDate(trail.updated_at)}
              </span>
            </div>

            <div className="mt-8 flex flex-wrap gap-2">
              <ButtonLink href="#prelasci" variant="lime">
                Zabeleži prelazak
              </ButtonLink>
              <Button
                variant="ghost-paper"
                aria-pressed={favorite}
                onClick={() => setFavorite((f) => !f)}
                icon={<Heart aria-hidden className={`size-4 ${favorite ? 'fill-lime text-lime' : ''}`} />}
              >
                {favorite ? 'U omiljenim' : 'Dodaj u omiljene'}
              </Button>
              <Button
                variant="ghost-paper"
                aria-pressed={following}
                onClick={() => setFollowing((f) => !f)}
                icon={following ? <Check aria-hidden className="size-4 text-lime" /> : undefined}
              >
                {following ? 'Pratite stazu' : 'Prati stazu'}
              </Button>
              {trail.can_edit && (
                <Button variant="ghost-paper" icon={<Pencil aria-hidden className="size-4" />}>
                  Izmeni stazu
                </Button>
              )}
            </div>
          </div>

          <div className="self-end border-t border-paper/20 pt-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
            <p className="flex items-center gap-2 text-caption font-bold text-lime">
              <Trophy aria-hidden className="size-4" />
              Rekord od {formatInt(featuredTransitCount)} zabeleženih prelazaka
            </p>
            <p className="display tnum mt-2 text-[56px] leading-none text-paper">{formatDuration(featuredRecord.duration_minutes)}</p>
            <p className="mt-2 text-caption text-paper/75">
              {featuredRecord.user.first_name} {featuredRecord.user.last_name[0]}., {formatKm(featuredRecord.distance_km)} km,{' '}
              {formatDate(featuredRecord.date)}
            </p>
            <div className="mt-5">
              <RatingInput value={rating} onChange={setRating} />
            </div>
          </div>
        </div>

        <div className="mt-12 md:mt-16">
          <TrailStats trail={trail} size="large" tone="forest" />
        </div>

        <div className="mt-14 grid grid-cols-[minmax(0,1fr)] gap-12 lg:grid-cols-[minmax(0,1fr)_500px] lg:gap-16">
          <div className="flex flex-col gap-12">
            <div className="grid grid-cols-[minmax(0,1fr)] gap-8 md:grid-cols-[240px_minmax(0,1fr)]">
              <AltitudeRuler highestPointM={trail.highest_point_m} totalAscentM={trail.total_ascent_m} tone="forest" />
              <dl className="grid grid-cols-2 content-start gap-x-6 gap-y-5">
                {[
                  ['Preporučena sezona', seasonLabel[trail.recommended_season]],
                  ['Polazak', startTimeLabel[trail.recommended_start_time]],
                  ['Veličina grupe', `${trail.group_size_min}–${trail.group_size_max} osoba`],
                  ['Pratilaca', formatInt(trail.followers_count)],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-caption text-paper/70">{k}</dt>
                    <dd className="mt-0.5 font-bold text-paper">{v}</dd>
                  </div>
                ))}
                <div className="col-span-2">
                  <dt className="text-caption text-paper/70">Potrebna oprema</dt>
                  <dd className="mt-0.5 text-paper">{trail.equipment}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="sr-only">Oznake</dt>
                  <dd>
                    <ul className="flex flex-wrap gap-2">
                      {activeTags.map((k) => (
                        <li key={k} className="inline-flex items-center gap-1.5 rounded-pill border border-paper/30 px-3 py-1 text-caption font-semibold text-paper">
                          <Check aria-hidden className="size-3.5 text-lime" />
                          {tagLabel[k]}
                        </li>
                      ))}
                    </ul>
                  </dd>
                </div>
              </dl>
            </div>

            <div>
              <h3 className="display text-[30px] text-paper">Ruta po deonicama</h3>
              <ol className="relative mt-6 flex flex-col gap-6 before:absolute before:top-2 before:bottom-2 before:left-[13px] before:w-px before:bg-paper/25">
                {trail.steps.map((s, i) => (
                  <li key={s} className="relative grid grid-cols-[28px_minmax(0,1fr)] gap-4">
                    <span className="tnum relative grid size-7 place-items-center rounded-full bg-lime text-caption font-bold text-forest">
                      {i + 1}
                    </span>
                    <span className="pt-0.5 text-paper">{s}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <WeatherPanel weather={weatherByStatus[status]} highestPointM={trail.highest_point_m} />

            <div className="rounded-ui border border-dashed border-paper/35 p-4">
              <p id="stanje-prototip" className="text-caption text-paper/75">
                Samo u prototipu: prikaz sva tri odgovora servera za prognozu
              </p>
              <div role="group" aria-labelledby="stanje-prototip" className="mt-2 flex flex-wrap gap-2">
                {(
                  [
                    ['live', 'Aktuelno'],
                    ['stale', 'Zastarelo'],
                    ['unavailable', 'Nedostupno'],
                  ] as const
                ).map(([st, label]) => (
                  <button
                    key={st}
                    type="button"
                    aria-pressed={status === st}
                    onClick={() => setStatus(st)}
                    className="min-h-11 rounded-pill border border-paper/35 px-4 text-caption font-bold text-paper transition-colors hover:border-paper aria-pressed:border-lime aria-pressed:bg-lime aria-pressed:text-forest"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
})
