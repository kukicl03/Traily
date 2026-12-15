// The crossing form, mirroring the Engine (backend services/transit_service.py; SPEC §3.4).
import { z } from 'zod'
import type { ServerFields } from '../../lib/serverErrors'
import { duration, number, parseDecimal, shown, shownDuration } from '../../lib/formNumbers'
import type { Transit, TransitInput, TransitWeather } from '../../types/api'
import { isIsoDate, todayIso } from '../auth/schemas'

export const TRANSIT_WEATHER = ['sunny', 'cloudy', 'rain', 'snow', 'fog'] as const satisfies readonly TransitWeather[]

/** TRANSIT_MAX_DURATION_MIN on the Engine: one week. */
const MAX_MINUTES = 7 * 24 * 60

export const transitSchema = z
  .object({
    date: z
      .string()
      .min(1, 'Izaberite datum prelaska.')
      .refine(isIsoDate, 'Unesite ispravan datum.')
      .refine((v) => v <= todayIso(), 'Datum prelaska ne može biti u budućnosti.'),
    duration: duration('Unesite koliko je prelazak trajao.').refine((d) => d.hours * 60 + d.minutes <= MAX_MINUTES, {
      path: ['hours'],
      message: 'Prelazak može trajati najviše 7 dana (168 sati).',
    }),
    distance_km: number({
      missing: 'Unesite pređenu distancu.',
      invalid: 'Unesite broj, npr. 14,5.',
      parse: parseDecimal,
      check: (km) => (km <= 0 ? 'Distanca mora biti veća od nule.' : undefined),
    }),
    weather: z.enum(TRANSIT_WEATHER, { error: 'Izaberite kakvo je bilo vreme.' }),
    image_url: z.string().nullable(),
  })
  .transform(
    ({ duration: { hours, minutes }, ...rest }): TransitInput => ({ ...rest, duration_minutes: hours * 60 + minutes }),
  )

export interface TransitFormValues {
  date: string
  duration: { hours: string; minutes: string }
  distance_km: string
  weather: TransitWeather | ''
  image_url: string | null
}

export const emptyTransit: TransitFormValues = {
  date: '',
  duration: { hours: '', minutes: '' },
  distance_km: '',
  weather: '',
  image_url: null,
}

export const toTransitValues = (t: Transit): TransitFormValues => ({
  date: t.date,
  duration: shownDuration(t.duration_minutes),
  distance_km: shown(t.distance_km),
  weather: t.weather,
  image_url: t.image_url,
})

export const transitServerFields: ServerFields<TransitFormValues> = {
  date: { field: 'date', message: 'Unesite ispravan datum koji nije u budućnosti.' },
  duration_minutes: { field: 'duration.hours', message: 'Proverite trajanje prelaska.' },
  distance_km: { field: 'distance_km', message: 'Proverite pređenu distancu.' },
  weather: { field: 'weather', message: 'Izaberite kakvo je bilo vreme.' },
  image_url: { field: 'image_url', message: 'Izaberite drugu fotografiju.' },
}
