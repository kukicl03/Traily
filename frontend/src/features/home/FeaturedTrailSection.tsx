// "Izdvojena staza": the first trail of the list above, shown in full. Rating, favourites, follow
// and transit logging belong to the trail page, which the main button opens.
import { useQuery } from '@tanstack/react-query'
import { Check, Star, Trophy } from 'lucide-react'
import { paths } from '../../app/paths'
import { seasonLabel, startTimeLabel, tagLabel, trailTypeLabel } from '../../i18n/labels'
import { formatDate, formatDecimal, formatDuration, formatInt, formatKm, plural } from '../../lib/format'
import type { TrailDetail, TrailTags, Weather } from '../../types/api'
import { LoadingRegion, Skeleton } from '../../components/feedback/Skeleton'
import { AltitudeRuler } from '../../components/trail/AltitudeRuler'
import { DifficultyBadge } from '../../components/trail/Difficulty'
import { TrailStats } from '../../components/trail/TrailStats'
import { WeatherPanel } from '../../components/weather/WeatherPanel'
import { ButtonLinkTo } from '../../components/ui/Button'
import { ContourField } from '../../components/ui/ContourField'
import { trailsUrl } from '../trails/filters'
import { popularTrailsQuery, trailDetailQuery, trailRecordQuery, trailWeatherQuery } from '../trails/queries'
import { POPULAR_LIMIT } from './PopularSection'

/** Shown when the forecast request itself fails; the rest of the section is unaffected. */
const noForecast: Weather = { status: 'unavailable', fetched_at: null, current: null, daily: null }

export function FeaturedTrailSection() {
  const popular = useQuery(popularTrailsQuery(POPULAR_LIMIT))
  const id = popular.data?.items[0]?.id
  const detail = useQuery({ ...trailDetailQuery(id ?? 0), enabled: id !== undefined })

  // No trail to feature, or the list failed: the list section above already says so.
  if (id === undefined || detail.isError) return null
  if (!detail.data)
    return (
      <section aria-label="Izdvojena staza" className="bg-forest py-16 md:py-24">
        <LoadingRegion label="Učitavamo izdvojenu stazu…" className="wrap flex flex-col gap-6">
          <Skeleton on="forest" className="h-16 w-full max-w-[820px]" />
          <Skeleton on="forest" className="h-5 w-80 max-w-full" />
          <Skeleton on="forest" className="mt-10 h-24 w-full" />
        </LoadingRegion>
      </section>
    )
  return <FeaturedTrail trail={detail.data} />
}

function Record({ trail }: { trail: TrailDetail }) {
  const { data } = useQuery(trailRecordQuery(trail.id))
  const record = data?.record
  return (
    <div className="self-end border-t border-paper/20 pt-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
      {record ? (
        <>
          <p className="flex items-center gap-2 text-caption font-bold text-lime">
            <Trophy aria-hidden className="size-4" />
            Rekord od {formatInt(data.total)} {plural(data.total, 'zabeleženog prelaska', 'zabeležena prelaska', 'zabeleženih prelazaka')}
          </p>
          <p className="display tnum mt-2 text-[56px] leading-none text-paper">{formatDuration(record.duration_minutes)}</p>
          <p className="mt-2 text-caption text-paper/75">
            {record.user.first_name} {record.user.last_name[0]}., {formatKm(record.distance_km)} km, {formatDate(record.date)}
          </p>
        </>
      ) : (
        data && <p className="text-paper/80">Još niko nije zabeležio prelazak ove staze.</p>
      )}
      {trail.average_rating !== null && (
        <p className={`tnum flex items-center gap-2 text-paper/80 ${data ? 'mt-5' : ''}`}>
          <Star aria-hidden className="size-5 fill-lime text-lime" />
          <span>
            <span className="font-bold text-paper">{formatDecimal(trail.average_rating)}</span> prosek od{' '}
            {formatInt(trail.rating_count)} {plural(trail.rating_count, 'ocene', 'ocene', 'ocena')}
          </span>
        </p>
      )}
    </div>
  )
}

function Forecast({ trail }: { trail: TrailDetail }) {
  const { data, isPending } = useQuery(trailWeatherQuery(trail.id))
  if (isPending)
    return (
      <LoadingRegion label="Učitavamo prognozu…">
        <Skeleton on="forest" className="h-[360px] w-full" />
      </LoadingRegion>
    )
  return <WeatherPanel weather={data ?? noForecast} highestPointM={trail.highest_point_m} />
}

function FeaturedTrail({ trail }: { trail: TrailDetail }) {
  const activeTags = (Object.keys(tagLabel) as (keyof TrailTags)[]).filter((k) => trail.tags[k])

  return (
    <section
      id="izdvojena"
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
                <span className="font-semibold text-paper">
                  {trail.author.first_name} {trail.author.last_name}
                </span>
                , ažurirano {formatDate(trail.updated_at)}
              </span>
            </div>

            <div className="mt-8 flex flex-wrap gap-2">
              <ButtonLinkTo to={paths.trail(trail.id)} variant="lime">
                Otvori stazu
              </ButtonLinkTo>
              <ButtonLinkTo
                to={trailsUrl(paths.trails, { mountain_range_id: String(trail.mountain_range.id) })}
                variant="ghost-paper"
              >
                Sve staze na masivu
              </ButtonLinkTo>
            </div>
          </div>

          <Record trail={trail} />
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

          <div>
            <Forecast trail={trail} />
          </div>
        </div>
      </div>
    </section>
  )
}
