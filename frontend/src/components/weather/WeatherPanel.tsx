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
import type { Weather } from '../../types/api'
import { weatherCodeLabel } from '../../i18n/labels'
import { formatDay, formatDecimal, formatInt, formatTime } from '../../lib/format'

/** Same value as the backend default STORM_WIND_KMH; shown only as a reading aid. */
const STRONG_WIND_KMH = 60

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

const deg = (c: number) => formatDecimal(Math.round(c * 10) / 10).replace('-', '−')

interface WeatherPanelProps {
  weather: Weather
  highestPointM: number
}

/** Summit bulletin: current reading set large, then three days side by side. */
export function WeatherPanel({ weather, highestPointM }: WeatherPanelProps) {
  return (
    <section aria-labelledby="uslovi-na-vrhu" className="rounded-ui bg-paper text-ink">
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-5 pt-5 md:px-6 md:pt-6">
        <h3 id="uslovi-na-vrhu" className="display text-[28px] leading-none text-forest">
          Uslovi na vrhu
        </h3>
        <p className="tnum text-caption font-semibold text-ink-muted">Najviša tačka, {formatInt(highestPointM)} m</p>
      </header>

      {weather.status === 'unavailable' || !weather.current || !weather.daily ? (
        <div className="m-5 flex items-start gap-3 border-t border-line pt-5 md:m-6" role="status">
          <CloudOff aria-hidden className="mt-0.5 size-5 shrink-0 text-ink-muted" />
          <div>
            <p className="font-bold text-ink">Prognoza trenutno nije dostupna</p>
            <p className="mt-1 text-ink-muted">
              Vremenski servis se ne javlja, a sačuvane kopije nema. Ostatak stranice radi normalno; pokušajte ponovo
              za nekoliko minuta.
            </p>
          </div>
        </div>
      ) : (
        <>
          {weather.status === 'stale' && (
            <p role="status" className="mx-5 mt-4 flex items-start gap-2 rounded-tag bg-warning-bg px-3 py-2.5 text-caption text-warning md:mx-6">
              <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
              <span>
                Podaci možda nisu aktuelni. Prikazujemo poslednju sačuvanu prognozu
                {weather.fetched_at && <> od {formatTime(weather.fetched_at)}</>}.
              </span>
            </p>
          )}

          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-end gap-5 px-5 pt-5 pb-6 md:gap-8 md:px-6">
            <div>
              <p className="text-caption font-semibold text-ink-muted">Sada</p>
              <p className="display tnum mt-1 text-[64px] leading-[0.85] text-forest md:text-[76px]">
                {deg(weather.current.temperature_c)}°
              </p>
            </div>
            <dl className="tnum grid gap-1.5 text-[15px]">
              {[
                { icon: Wind, label: 'Vetar', value: `${formatInt(weather.current.wind_kmh)} km/h` },
                { icon: Droplets, label: 'Padavine', value: `${formatDecimal(weather.current.precipitation_mm)} mm` },
                { icon: Eye, label: 'Vidljivost', value: `${formatDecimal(weather.current.visibility_m / 1000)} km` },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-center justify-between gap-3 border-b border-line pb-1.5 last:border-b-0">
                  <dt className="flex items-center gap-2 text-ink-muted">
                    <Icon aria-hidden className="size-4 text-sky" />
                    {label}
                  </dt>
                  <dd className="font-bold text-ink">{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <ol aria-label="Prognoza za naredna tri dana" className="tnum grid grid-cols-3 border-t border-line">
            {weather.daily.map((d) => {
              const Icon = iconFor(d.weather_code)
              const strong = d.wind_max_kmh >= STRONG_WIND_KMH
              return (
                <li key={d.date} className="flex min-w-0 flex-col gap-2 border-l border-line px-3 py-4 first:border-l-0 md:px-5">
                  <p className="truncate text-caption font-bold text-ink capitalize">{formatDay(d.date)}</p>
                  <Icon aria-hidden className="size-6 text-sky" />
                  <p className="truncate text-caption text-ink-muted">{weatherCodeLabel(d.weather_code)}</p>
                  <p className="text-[15px] text-ink">
                    <span className="sr-only">Najniža </span>
                    {deg(d.temperature_min_c)}° <span aria-hidden className="text-ink-muted">/</span>
                    <span className="sr-only">, najviša </span> <span className="font-bold">{deg(d.temperature_max_c)}°</span>
                  </p>
                  {strong ? (
                    <p className="inline-flex w-fit items-center gap-1 rounded-tag bg-warning-bg px-1.5 py-0.5 text-caption font-bold text-warning">
                      <TriangleAlert aria-hidden className="size-3.5" />
                      {formatInt(d.wind_max_kmh)} km/h
                      <span className="sr-only">, jak vetar</span>
                    </p>
                  ) : (
                    <p className="text-caption text-ink-muted">
                      Vetar {formatInt(d.wind_max_kmh)} km/h
                    </p>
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
        </>
      )}
    </section>
  )
}
