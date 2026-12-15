import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  CloudOff,
  Droplets,
  Eye,
  Sun,
  TriangleAlert,
  Wind,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Weather, WeatherDay } from '../../types/api'
import { weatherCodeLabel } from '../../i18n/labels'
import { formatDay, formatDecimal, formatInt, formatMoment, formatTime, joinWords } from '../../lib/format'
import { WeatherWarning } from './WeatherWarning'
import { STRONG_WIND_KMH, severeDays } from './severeWeather'

function iconFor(code: number): LucideIcon {
  if (code === 0) return Sun
  if (code <= 2) return CloudSun
  if (code === 3) return Cloud
  if (code === 45 || code === 48) return CloudFog
  if (code >= 51 && code <= 57) return CloudDrizzle
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return CloudRain
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return CloudSnow
  if (code >= 95) return CloudLightning
  return Cloud
}

const minus = (text: string) => text.replace('-', '−')
const deg = (c: number) => minus(formatDecimal(Math.round(c * 10) / 10))
/** Whole degrees; `|| 0` turns a rounded −0 into 0. */
const wholeDeg = (c: number) => minus(formatInt(Math.round(c) || 0))

/**
 * - `band`: the Paper card on the home page's Forest band.
 * - `page`: the trail page: Sky ground, so it stands on both Forest and Paper; an h2; adds each
 *   day's precipitation and the severe weather notes. The page announces the state itself.
 */
export type WeatherVariant = 'band' | 'page'

/** Title, height of the summit, and whatever state the forecast is in. */
export function WeatherCard({
  highestPointM,
  variant = 'band',
  children,
}: {
  highestPointM: number
  variant?: WeatherVariant
  children: ReactNode
}) {
  const Heading = variant === 'page' ? 'h2' : 'h3'
  return (
    <section aria-labelledby="uslovi-na-vrhu" className={`rounded-ui text-ink ${variant === 'page' ? 'flow-root bg-sky-bg' : 'bg-paper'}`}>
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-5 pt-5 md:px-6 md:pt-6">
        <Heading id="uslovi-na-vrhu" className="display text-[28px] leading-none text-forest">
          Uslovi na vrhu
        </Heading>
        <p className="tnum text-caption font-semibold text-ink-muted">Najviša tačka, {formatInt(highestPointM)} m</p>
      </header>
      {children}
    </section>
  )
}

/** Compact message in place of the forecast: there is none, or it did not load. */
export function WeatherMessage({
  title,
  children,
  action,
  role,
}: {
  title: string
  children: ReactNode
  action?: ReactNode
  role?: 'status'
}) {
  return (
    <div className="m-5 flex items-start gap-3 border-t border-line pt-5 md:m-6" role={role}>
      <CloudOff aria-hidden className="mt-0.5 size-5 shrink-0 text-ink-muted" />
      <div>
        <p className="font-bold text-ink">{title}</p>
        <p className="mt-1 text-ink-muted">{children}</p>
        {action && <div className="mt-4">{action}</div>}
      </div>
    </div>
  )
}

interface WeatherPanelProps {
  weather: Weather
  highestPointM: number
  variant?: WeatherVariant
  /** Shown under the "unavailable" message (the trail page offers one manual check). */
  unavailableAction?: ReactNode
}

/** Summit bulletin: current reading set large, then three days side by side. */
export function WeatherPanel({ weather, highestPointM, variant = 'band', unavailableAction }: WeatherPanelProps) {
  const onPage = variant === 'page'
  const { current, daily } = weather
  const dayDeg = onPage ? wholeDeg : deg

  if (weather.status === 'unavailable' || !current || !daily)
    return (
      <WeatherCard highestPointM={highestPointM} variant={variant}>
        <WeatherMessage
          title="Prognoza trenutno nije dostupna"
          role={onPage ? undefined : 'status'}
          action={unavailableAction}
        >
          Vremenski servis se ne javlja, a sačuvane kopije nema. Ostatak stranice radi normalno; pokušajte ponovo za
          nekoliko minuta.
        </WeatherMessage>
      </WeatherCard>
    )

  return (
    <WeatherCard highestPointM={highestPointM} variant={variant}>
      {weather.status === 'stale' && (
        <p
          role={onPage ? undefined : 'status'}
          className="mx-5 mt-4 flex items-start gap-2 rounded-tag bg-warning-bg px-3 py-2.5 text-caption text-warning md:mx-6"
        >
          <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span>
            Podaci možda nisu aktuelni. Prikazujemo poslednju sačuvanu prognozu
            {weather.fetched_at && <> od {formatMoment(weather.fetched_at)}</>}.
          </span>
        </p>
      )}

      {/* On the trail page the readings drop below the temperature when they do not fit beside it. */}
      <div
        className={`items-end px-5 pt-5 pb-6 md:px-6 ${
          onPage ? 'flex flex-wrap gap-x-4 gap-y-5 md:gap-x-8' : 'grid grid-cols-[auto_minmax(0,1fr)] gap-5 md:gap-8'
        }`}
      >
        <div>
          <p className="text-caption font-semibold text-ink-muted">
            {onPage && weather.status === 'stale' ? 'Poslednje poznato' : 'Sada'}
          </p>
          <p className={`display tnum mt-1 leading-[0.85] whitespace-nowrap text-forest md:text-[76px] ${onPage ? 'text-[56px]' : 'text-[64px]'}`}>
            {deg(current.temperature_c)}
            {onPage ? (
              <span className="ml-1 align-top font-sans text-h3 leading-none font-semibold tracking-normal text-moss">°C</span>
            ) : (
              '°'
            )}
          </p>
        </div>
        <dl className={`tnum grid gap-1.5 text-small ${onPage ? 'grow basis-[155px]' : ''}`}>
          {[
            { icon: Wind, label: 'Vetar', value: `${formatInt(current.wind_kmh)} km/h` },
            { icon: Droplets, label: 'Padavine', value: `${formatDecimal(current.precipitation_mm)} mm` },
            { icon: Eye, label: 'Vidljivost', value: `${formatDecimal(current.visibility_m / 1000)} km` },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-center justify-between gap-3 border-b border-line pb-1.5 last:border-b-0">
              <dt className="flex items-center gap-2 text-ink-muted">
                <Icon aria-hidden className="size-4 text-sky" />
                {label}
              </dt>
              <dd className={`font-bold text-ink ${onPage ? 'whitespace-nowrap' : ''}`}>{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      {onPage && <SevereNotes daily={daily} />}

      <ol aria-label="Prognoza za naredna tri dana" className="tnum grid grid-cols-3 border-t border-line">
        {daily.map((d) => {
          const Icon = iconFor(d.weather_code)
          const strong = d.wind_max_kmh >= STRONG_WIND_KMH
          return (
            <li
              key={d.date}
              className={`min-w-0 gap-2 border-l border-line px-3 py-4 first:border-l-0 ${
                // Shared rows on the trail page: a two-line condition in one day keeps all days level.
                onPage ? 'row-span-6 grid grid-rows-subgrid md:px-5' : 'flex flex-col md:px-5'
              }`}
            >
              <p className={`text-caption font-bold text-ink capitalize ${onPage ? '' : 'truncate'}`}>{formatDay(d.date)}</p>
              <Icon aria-hidden className="size-6 text-sky" />
              <p className={`text-caption text-ink-muted ${onPage ? '' : 'truncate'}`}>
                {weatherCodeLabel(d.weather_code)}
              </p>
              <p className="text-small text-ink">
                <span className="sr-only">Najniža </span>
                {dayDeg(d.temperature_min_c)}° <span aria-hidden className="text-ink-muted">/</span>
                <span className="sr-only">, najviša </span> <span className="font-bold">{dayDeg(d.temperature_max_c)}°</span>
              </p>
              {onPage && (
                <p className="flex items-center gap-1 text-caption text-ink-muted">
                  <Droplets aria-hidden className="size-3.5 shrink-0 text-sky" />
                  <span className="sr-only">Padavine </span>
                  {formatDecimal(d.precipitation_mm)} mm
                </p>
              )}
              {strong ? (
                <p className="inline-flex w-fit items-center gap-1 rounded-tag bg-warning-bg px-1.5 py-0.5 text-caption font-bold text-warning">
                  <TriangleAlert aria-hidden className="size-3.5" />
                  {formatInt(d.wind_max_kmh)} km/h
                  <span className="sr-only">, jak vetar</span>
                </p>
              ) : onPage ? (
                <p className="flex items-center gap-1 text-caption text-ink-muted">
                  <Wind aria-hidden className="size-3.5 shrink-0 text-sky" />
                  <span className="sr-only">Vetar do </span>
                  {formatInt(d.wind_max_kmh)} km/h
                </p>
              ) : (
                <p className="text-caption text-ink-muted">Vetar {formatInt(d.wind_max_kmh)} km/h</p>
              )}
            </li>
          )
        })}
      </ol>

      {weather.status === 'live' && weather.fetched_at && (
        <p className="border-t border-line px-5 py-3 text-caption text-ink-muted md:px-6">
          Ažurirano u {formatTime(weather.fetched_at)}. Prognoza se osvežava na svakih 30 minuta.
        </p>
      )}
    </WeatherCard>
  )
}

/** One note per kind, so two windy days do not look like two warnings. */
function SevereNotes({ daily }: { daily: WeatherDay[] }) {
  const days = severeDays(daily)
  if (days.length === 0) return null
  const kinds = [...new Set(days.map(({ kind }) => kind))]
  return (
    <div className="flex flex-col gap-2 px-5 pb-5 md:px-6">
      {kinds.map((kind) => {
        const own = days.filter((d) => d.kind === kind)
        const whole = (words: string) => words.replaceAll(' ', '\u00a0') // a date or a figure stays on one line
        const text = joinWords(
          own.map(({ day, reading }) => whole(formatDay(day.date).replace(',', '')) + (reading ? ` (${whole(reading)})` : '')),
        )
        return (
          <WeatherWarning key={kind} kind={kind}>
            Prognoza za {text.endsWith('.') ? text : `${text}.`}
          </WeatherWarning>
        )
      })}
    </div>
  )
}
