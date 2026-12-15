import { formatDecimal, formatInt } from '../../lib/format'
import type { StormKind, WeatherDay } from '../../types/api'

// Same values as the backend defaults STORM_WIND_KMH and STORM_PRECIPITATION_MM. A reading aid on
// the forecast only: the Engine alone decides when followers get a storm warning (SPEC §3.6.3).
export const STRONG_WIND_KMH = 60
const HEAVY_PRECIPITATION_MM = 20
/** WMO codes 95–99. */
const THUNDERSTORM_CODE = 95

/** Days of the forecast worth a warning, with the figure that explains it. */
export function severeDays(daily: WeatherDay[]): { kind: StormKind; day: WeatherDay; reading?: string }[] {
  return daily.flatMap((day) => [
    ...(day.weather_code >= THUNDERSTORM_CODE ? [{ kind: 'thunderstorm' as const, day }] : []),
    ...(day.wind_max_kmh >= STRONG_WIND_KMH
      ? [{ kind: 'strong_wind' as const, day, reading: `do ${formatInt(day.wind_max_kmh)} km/h` }]
      : []),
    ...(day.precipitation_mm >= HEAVY_PRECIPITATION_MM
      ? [{ kind: 'heavy_precipitation' as const, day, reading: `${formatDecimal(day.precipitation_mm)} mm` }]
      : []),
  ])
}
