// Recorded crossings and the fastest one (SPEC §3.4). Everyone reads; the form opens from here and
// from the page header, and the user's own rows can be edited and deleted (`can.manageOwn`).
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Footprints, Trophy } from 'lucide-react'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { paths } from '../../app/paths'
import { can } from '../../auth/permissions'
import { loginUrl } from '../../auth/redirect'
import { useAuth } from '../../auth/useAuth'
import { transitWeatherLabel } from '../../i18n/labels'
import { formatDate, formatDuration, formatInt, formatKm, plural } from '../../lib/format'
import type { TrailDetail, Transit } from '../../types/api'
import { EmptyState } from '../../components/feedback/EmptyState'
import { QueryState } from '../../components/feedback/QueryState'
import { LoadingRegion, Skeleton } from '../../components/feedback/Skeleton'
import { transitWeatherIcon } from '../../components/weather/transitWeather'
import { SuccessStatus } from '../../components/feedback/SuccessStatus'
import { Avatar } from '../../components/ui/Avatar'
import { Button, ButtonLinkTo } from '../../components/ui/Button'
import { Pagination } from '../../components/ui/Pagination'
import { SectionHeading } from '../../components/ui/SectionHeading'
import { trailTransitsQuery } from '../trails/queries'
import { TransitDialog } from '../transits/TransitDialog'
import { useTransitActions } from '../transits/useTransitActions'
import { UserPhoto } from './UserPhoto'
import { usePagedList } from './usePagedList'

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

function TransitRow({ transit, fastest, own }: { transit: Transit; fastest: boolean; own?: ReactNode }) {
  const Icon = transitWeatherIcon[transit.weather]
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
      {own && <div className="col-span-full pl-[52px]">{own}</div>}
    </li>
  )
}

interface TrailTransitsProps {
  trail: TrailDetail
  /** The form, opened from the page header or from this section. */
  recording: boolean
  onRecordingChange: (open: boolean) => void
}

export function TrailTransits({ trail, recording, onRecordingChange }: TrailTransitsProps) {
  const { status, user } = useAuth()
  const { pathname } = useLocation()
  const { page, changePage, top } = usePagedList()
  const [notice, setNotice] = useState<string | null>(null)
  const query = useQuery({ ...trailTransitsQuery(trail.id, page), placeholderData: keepPreviousData })

  const finish = (text: string, toPage: number) => {
    setNotice(text)
    // After the dialog has closed: behind it the page is inert and takes no focus.
    window.setTimeout(() => changePage(toPage))
  }
  const own = useTransitActions({
    onSaved: () => finish('Izmene prelaska su sačuvane.', page),
    // The last row of the last page: show the page before it.
    onDeleted: () => finish('Prelazak je obrisan.', query.data?.items.length === 1 && page > 1 ? page - 1 : page),
  })

  return (
    <section id="prelasci" aria-labelledby="prelasci-naslov" className="bg-stone py-14 md:py-20">
      <div className="wrap">
        <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
          <SectionHeading id="prelasci-naslov">Prelasci</SectionHeading>
          {status === 'authenticated' ? (
            <Button variant="primary" icon={<Footprints aria-hidden className="size-4" />} onClick={() => onRecordingChange(true)}>
              Zabeleži prelazak
            </Button>
          ) : (
            status !== 'restoring' && (
              <ButtonLinkTo to={loginUrl(pathname)}>Prijavite se da zabeležite prelazak</ButtonLinkTo>
            )
          )}
        </div>
        <div ref={top} tabIndex={-1} role="group" aria-label="Zabeleženi prelasci" className="mt-8 scroll-mt-28 focus:outline-none md:mt-10">
          <SuccessStatus className="mb-6 w-fit">
            {notice && (
              <span>
                {notice}{' '}
                <Link to={paths.journal} className="underline underline-offset-4">
                  Otvori dnevnik
                </Link>
              </span>
            )}
          </SuccessStatus>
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
                <div aria-busy={query.isPlaceholderData}>
                  <p className="tnum border-b border-forest/20 pb-3 text-small text-ink-muted">
                    {formatInt(data.total)} {plural(data.total, 'prelazak', 'prelaska', 'prelazaka')}, najnoviji prvi
                  </p>
                  <ul className={`divide-y divide-forest/15 transition-opacity ${query.isPlaceholderData ? 'opacity-60' : ''}`}>
                    {data.items.map((t) => (
                      <TransitRow
                        key={t.id}
                        transit={t}
                        fastest={t.id === data.record?.id}
                        own={can.manageOwn(user, t) && own.buttons(t)}
                      />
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
      {status === 'authenticated' && (
        <>
          <TransitDialog
            trail={trail}
            open={recording}
            onClose={() => onRecordingChange(false)}
            onSaved={() => finish('Prelazak je sačuvan.', 1)}
          />
          {own.dialogs}
        </>
      )}
    </section>
  )
}
