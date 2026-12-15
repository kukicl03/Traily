// Summit weather with its own loading, error and availability states. Nothing here can affect the
// rest of the page: the query is separate and every outcome renders inside the same card.
import type { UseQueryResult } from '@tanstack/react-query'
import { RotateCcw } from 'lucide-react'
import { isNotImplemented } from '../../api/errors'
import { errorMessage } from '../../i18n/errors'
import { formatTime } from '../../lib/format'
import type { Weather } from '../../types/api'
import { Skeleton } from '../../components/feedback/Skeleton'
import { Button } from '../../components/ui/Button'
import { WeatherCard, WeatherMessage, WeatherPanel } from '../../components/weather/WeatherPanel'

interface TrailWeatherProps {
  /** Owned by the page, so it starts together with the trail itself. */
  query: UseQueryResult<Weather>
  highestPointM: number
}

function announcement({ data, isPending, isFetching }: UseQueryResult<Weather>): string {
  if (isPending || (isFetching && data?.status !== 'live')) return 'Učitavamo prognozu…'
  if (!data) return 'Prognoza nije učitana.'
  if (data.status === 'live') return ''
  if (data.status === 'stale') return 'Prikazana je poslednja sačuvana prognoza. Podaci možda nisu aktuelni.'
  return 'Prognoza trenutno nije dostupna.'
}

export function TrailWeather({ query, highestPointM }: TrailWeatherProps) {
  const { data, error, isPending, isFetching, refetch } = query
  const card = { highestPointM, variant: 'page' } as const

  // One request per click; whether the weather service is called at all is the Engine's decision.
  const check = (
    <Button
      icon={<RotateCcw aria-hidden className="size-4" />}
      aria-disabled={isFetching}
      onClick={() => !isFetching && void refetch()}
    >
      {isFetching ? 'Proveravamo…' : 'Proveri ponovo'}
    </Button>
  )

  return (
    <div aria-busy={isFetching}>
      <p role="status" className="sr-only">
        {announcement(query)}
      </p>
      {data ? (
        <WeatherPanel
          {...card}
          weather={data}
          unavailableAction={
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {check}
              <span className="tnum text-caption text-ink-muted">
                Provereno u {formatTime(new Date(query.dataUpdatedAt).toISOString())}
              </span>
            </div>
          }
        />
      ) : isPending ? (
        <WeatherCard {...card}>
          <div className="grid gap-5 px-5 pt-5 pb-6 md:px-6">
            <div className="grid grid-cols-[120px_minmax(0,1fr)] items-end gap-5 md:gap-8">
              <Skeleton on="stone" className="h-16" />
              <Skeleton on="stone" className="h-24" />
            </div>
            <Skeleton on="stone" className="h-[190px]" />
          </div>
        </WeatherCard>
      ) : isNotImplemented(error) ? (
        <WeatherCard {...card}>
          <WeatherMessage title="Funkcija još nije dostupna">
            Prognoza za vrh je u pripremi na serveru i pojaviće se ovde čim bude spremna.
          </WeatherMessage>
        </WeatherCard>
      ) : (
        <WeatherCard {...card}>
          <WeatherMessage title="Prognoza nije učitana" action={check}>
            {errorMessage(error)}
          </WeatherMessage>
        </WeatherCard>
      )}
    </div>
  )
}
