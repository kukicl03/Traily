// Recorded crossings and the fastest one (SPEC §3.4). Read only: the form and the edit and delete
// actions plug in through `action` and `can.manageOwn` when crossings can be logged.
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Cloud, CloudFog, CloudRain, CloudSnow, Sun, Trophy } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { transitWeatherLabel } from '../../i18n/labels'
import { formatDate, formatDuration, formatInt, formatKm, plural } from '../../lib/format'
import type { Transit, TransitWeather } from '../../types/api'
import { EmptyState } from '../../components/feedback/EmptyState'
import { QueryState } from '../../components/feedback/QueryState'
import { LoadingRegion, Skeleton } from '../../components/feedback/Skeleton'
import { Avatar } from '../../components/ui/Avatar'
import { Pagination } from '../../components/ui/Pagination'
import { SectionHeading } from '../../components/ui/SectionHeading'
import { trailTransitsQuery } from '../trails/queries'
import { UserPhoto } from './UserPhoto'
import { usePagedList } from './usePagedList'

const weatherIcon: Record<TransitWeather, LucideIcon> = {
  sunny: Sun,
  cloudy: Cloud,
  rain: CloudRain,
  snow: CloudSnow,
  fog: CloudFog,
}

const columns = 'grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-16'

const fullName = (t: Transit) => `${t.user.first_name} ${t.user.last_name}`

function FastestTransit({ record }: { record: Transit }) {
  return (
    <div className="border-t-2 border-forest pt-5">
      <h3 className="flex items-center gap-2 text-caption font-bold text-forest">
        <Trophy aria-hidden className="size-4" />
        Najbrži prelazak
      </h3>
      <p className="display tnum mt-3 text-[56px] leading-none text-forest">{formatDuration(record.duration_minutes)}</p>
      <p className="mt-4 font-bold wrap-break-word">{fullName(record)}</p>
      <p className="tnum text-small text-ink-muted">
        {formatKm(record.distance_km)} km, {formatDate(record.date)}
      </p>
    </div>
  )
}

function TransitRow({ transit, fastest }: { transit: Transit; fastest: boolean }) {
  const Icon = weatherIcon[transit.weather]
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 py-4 md:grid-cols-[minmax(0,1fr)_124px_72px_104px_80px]">
      <div className="flex min-w-0 items-center gap-3">
        <Avatar user={transit.user} size={40} />
        <div className="min-w-0">
          <p className="font-bold wrap-break-word">{fullName(transit)}</p>
          <p className="tnum text-caption text-ink-muted">{formatDate(transit.date)}</p>
        </div>
      </div>
      <p className="tnum flex items-center gap-1.5 font-bold whitespace-nowrap text-forest">
        {fastest && <Trophy aria-hidden className="size-4" />}
        <span className="sr-only">{fastest ? 'Najbrži prelazak, trajanje ' : 'Trajanje '}</span>
        {formatDuration(transit.duration_minutes)}
      </p>
      {/* Phones: distance and weather under the name; from 768 px each has its own column. */}
      <div className="col-span-full flex items-center gap-4 pl-[52px] text-small text-ink-muted md:contents">
        <p className="tnum whitespace-nowrap">
          <span className="sr-only">Distanca </span>
          {formatKm(transit.distance_km)} km
        </p>
        <p className="flex items-center gap-1.5">
          <Icon aria-hidden className="size-4 text-sky" />
          <span className="sr-only">Vremenski uslovi: </span>
          {transitWeatherLabel[transit.weather]}
        </p>
        <UserPhoto
          url={transit.image_url}
          label={`Fotografija sa prelaska, ${fullName(transit)}`}
          className="ml-auto h-14 w-20 shrink-0 md:ml-0"
        />
      </div>
    </li>
  )
}

export function TrailTransits({ trailId, action }: { trailId: number; action?: ReactNode }) {
  const { page, changePage, top } = usePagedList()
  const query = useQuery({ ...trailTransitsQuery(trailId, page), placeholderData: keepPreviousData })

  return (
    <section id="prelasci" aria-labelledby="prelasci-naslov" className="bg-stone py-14 md:py-20">
      <div className="wrap">
        <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
          <SectionHeading id="prelasci-naslov">Prelasci</SectionHeading>
          {action}
        </div>
        <div className="mt-8 md:mt-10">
          <QueryState
            query={query}
            feature="Dnevnik prelazaka"
            errorTitle="Prelasci nisu učitani"
            headingLevel={3}
            loading={
              <LoadingRegion label="Učitavamo prelaske…" className={columns}>
                <Skeleton on="stone" className="h-40" />
                <Skeleton on="stone" className="h-72" />
              </LoadingRegion>
            }
            isEmpty={(data) => data.total === 0}
            empty={
              <EmptyState title="Još niko nije zabeležio prelazak" headingLevel={3}>
                Prvi zabeležen prelazak ove staze biće i njen rekord.
              </EmptyState>
            }
          >
            {(data) => (
              <div className={data.record ? columns : ''}>
                {data.record && <FastestTransit record={data.record} />}
                <div
                  ref={top}
                  tabIndex={-1}
                  role="group"
                  aria-label="Zabeleženi prelasci"
                  aria-busy={query.isPlaceholderData}
                  className="focus:outline-none"
                >
                  <p className="tnum border-b border-forest/20 pb-3 text-small text-ink-muted">
                    {formatInt(data.total)} {plural(data.total, 'prelazak', 'prelaska', 'prelazaka')}, najnoviji prvi
                  </p>
                  <ul className={`divide-y divide-forest/15 transition-opacity ${query.isPlaceholderData ? 'opacity-60' : ''}`}>
                    {data.items.map((t) => (
                      <TransitRow key={t.id} transit={t} fastest={t.id === data.record?.id} />
                    ))}
                  </ul>
                  <Pagination
                    page={page}
                    perPage={data.per_page}
                    total={data.total}
                    onPageChange={changePage}
                    label="Strane prelazaka"
                  />
                </div>
              </div>
            )}
          </QueryState>
        </div>
      </div>
    </section>
  )
}
