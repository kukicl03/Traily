// One crossing in the personal journal: the day set large like a page of a field notebook, what
// was crossed and how it went, and a photograph (the user's own, otherwise the trail's).
import type { ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { paths } from '../../app/paths'
import { Skeleton } from '../../components/feedback/Skeleton'
import { TrailMedia } from '../../components/trail/TrailCard'
import { transitWeatherIcon } from '../../components/weather/transitWeather'
import { transitWeatherLabel } from '../../i18n/labels'
import { formatDate, formatDuration, formatInt, formatKm, formatWeekday } from '../../lib/format'
import type { Transit } from '../../types/api'
import { UserPhoto } from '../trail/UserPhoto'
import { trailDetailQuery } from '../trails/queries'

export function JournalEntry({ transit, actions }: { transit: Transit; actions: ReactNode }) {
  // `Transit` carries only the trail's name; its place and photograph come from the trail itself.
  // Without them the entry is still complete, so a failure is not reported here.
  const { data: trail, isPending } = useQuery({ ...trailDetailQuery(transit.trail_id), staleTime: 5 * 60_000 })
  const Weather = transitWeatherIcon[transit.weather]
  const day = Number(transit.date.slice(8, 10))

  return (
    <article className="grid grid-cols-[64px_minmax(0,1fr)] gap-x-4 gap-y-5 py-8 md:grid-cols-[96px_minmax(0,1fr)_220px] md:gap-x-8 xl:grid-cols-[112px_minmax(0,1fr)_280px]">
      <p>
        <span className="sr-only">{formatDate(transit.date)}</span>
        <span aria-hidden className="display tnum block text-[56px] leading-[0.8] text-forest md:text-[80px]">
          {day}
        </span>
        <span aria-hidden className="mt-3 block text-caption text-ink-muted">
          {formatWeekday(transit.date)}
        </span>
      </p>

      <div className="min-w-0">
        <h3 className="display text-[26px] leading-[1.1] wrap-break-word text-forest md:text-[32px]">
          <Link
            to={paths.trail(transit.trail_id)}
            className="underline decoration-transparent decoration-1 underline-offset-[5px] transition-[text-decoration-color] hover:decoration-forest"
          >
            {transit.trail_name}
          </Link>
        </h3>
        <p className="tnum mt-1.5 min-h-[1.45em] text-caption font-semibold text-ink-muted">
          {trail && `${trail.mountain_range.name}, najviša tačka ${formatInt(trail.highest_point_m)} m`}
        </p>
        <dl className="mt-4 flex flex-wrap gap-x-5 gap-y-3 md:gap-x-8">
          <div>
            <dt className="text-label font-semibold text-ink-muted">Trajanje</dt>
            <dd className="tnum font-bold text-forest">{formatDuration(transit.duration_minutes)}</dd>
          </div>
          <div>
            <dt className="text-label font-semibold text-ink-muted">Distanca</dt>
            <dd className="tnum font-bold text-forest">{formatKm(transit.distance_km)} km</dd>
          </div>
          <div>
            <dt className="text-label font-semibold text-ink-muted">Vreme</dt>
            <dd className="flex items-center gap-1.5 font-bold text-forest">
              <Weather aria-hidden className="size-4 text-sky" />
              {transitWeatherLabel[transit.weather]}
            </dd>
          </div>
        </dl>
        <div className="mt-3">{actions}</div>
      </div>

      <div className="col-start-2 md:col-start-3">
        {transit.image_url ? (
          <UserPhoto
            url={transit.image_url}
            label={`Vaša fotografija sa prelaska, ${transit.trail_name}, ${formatDate(transit.date)}`}
            className="aspect-[4/5] w-full max-w-[280px]"
          />
        ) : trail ? (
          <TrailMedia trail={trail} className="aspect-[3/2] w-full max-w-[280px]" />
        ) : (
          isPending && <Skeleton className="aspect-[3/2] w-full max-w-[280px]" />
        )}
      </div>
    </article>
  )
}
