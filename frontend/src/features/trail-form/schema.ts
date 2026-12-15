// Trail form rules, mirroring the Engine (backend trail_service.py `_validate_trail_input`,
// docs/API.md §2 TrailInput). Inputs are text, so numbers are parsed here with the Serbian comma.
// Two limits are the client's own: 8.849 m for the summit (the altitude scale draws a line for
// every 500 m) and nine digits elsewhere, because larger numbers do not fit the database column.
import { z } from 'zod'
import { WHOLE, duration, number, parseDecimal, parseInteger, shown } from '../../lib/formNumbers'
import { difficultyLabel, seasonLabel, startTimeLabel, trailTypeLabel } from '../../i18n/labels'
import type { TrailDetail, TrailInput, TrailTags } from '../../types/api'

export { parseDecimal, parseInteger }

export const NAME_MAX = 200
const HIGHEST_SUMMIT_M = 8849

const keys = <T extends string>(labels: Record<T, string>) => Object.keys(labels) as [T, ...T[]]
export const TRAIL_TYPES = keys(trailTypeLabel)
export const DIFFICULTIES = keys(difficultyLabel)
export const SEASONS = keys(seasonLabel)
export const START_TIMES = keys(startTimeLabel)

const text = (missing: string) => z.string().trim().min(1, missing)

const atLeast = (min: number, message: string) => (v: number) => (v < min ? message : undefined)
const coordinate = (missing: string, limit: number, message: string) =>
  number({
    missing,
    invalid: 'Unesite decimalne stepene, npr. 43,3958.',
    parse: parseDecimal,
    check: (v) => (Math.abs(v) > limit ? message : undefined),
  })

const people = (missing: string) =>
  number({ missing, invalid: WHOLE, parse: parseInteger, check: atLeast(1, 'Najmanje jedna osoba.') })
export const trailFormSchema = z
  .object({
    name: text('Unesite naziv staze.').max(NAME_MAX, `Najviše ${NAME_MAX} znakova.`),
    mountain_range_id: z.string().min(1, 'Izaberite planinski masiv.').transform(Number),
    trail_type: z.enum(TRAIL_TYPES, { error: 'Izaberite tip staze.' }),
    difficulty: z.enum(DIFFICULTIES, { error: 'Izaberite težinu.' }),
    length_km: number({
      missing: 'Unesite dužinu staze.',
      invalid: 'Unesite broj kilometara, npr. 14,5.',
      parse: parseDecimal,
      check: (v) => (v <= 0 ? 'Dužina mora biti veća od nule.' : undefined),
    }),
    total_ascent_m: number({
      missing: 'Unesite ukupan uspon.',
      invalid: WHOLE,
      parse: parseInteger,
      check: atLeast(0, 'Uspon ne može biti negativan.'),
    }),
    // Nested, so that its own rule runs even while other fields are still empty.
    duration: duration('Unesite procenjeno trajanje.'),
    highest_point_m: number({
      missing: 'Unesite nadmorsku visinu najviše tačke.',
      invalid: WHOLE,
      parse: parseInteger,
      check: (v) =>
        v < 0 ? 'Visina ne može biti negativna.' : v > HIGHEST_SUMMIT_M ? 'Najviši vrh na svetu ima 8.849 m. Proverite visinu.' : undefined,
    }),
    peak_latitude: coordinate('Unesite geografsku širinu.', 90, 'Geografska širina ide od −90 do 90.'),
    peak_longitude: coordinate('Unesite geografsku dužinu.', 180, 'Geografska dužina ide od −180 do 180.'),
    recommended_season: z.enum(SEASONS, { error: 'Izaberite sezonu.' }),
    recommended_start_time: z.enum(START_TIMES, { error: 'Izaberite vreme polaska.' }),
    group: z
      .object({ min: people('Unesite najmanji broj.'), max: people('Unesite najveći broj.') })
      .refine((g) => g.max >= g.min, { path: ['max'], message: 'Mora biti bar koliko i najmanja grupa.' }),
    equipment: text('Navedite potrebnu opremu.'),
    steps: z.array(z.object({ text: text('Opišite deonicu ili je uklonite.') })).min(1, 'Dodajte bar jednu deonicu.'),
    image_url: z.string().nullable(),
    tags: z.object({
      is_marked: z.boolean(),
      has_water_source: z.boolean(),
      has_mountain_hut: z.boolean(),
      kid_friendly: z.boolean(),
      pets_allowed: z.boolean(),
    } satisfies Record<keyof TrailTags, z.ZodBoolean>),
  })
  .transform(
    ({ duration, group, steps, ...rest }): TrailInput => ({
      ...rest,
      estimated_duration_min: duration.hours * 60 + duration.minutes,
      group_size_min: group.min,
      group_size_max: group.max,
      steps: steps.map((s) => s.text),
    }),
  )

type SchemaInput = z.input<typeof trailFormSchema>
/** What the inputs hold. Choices start empty, hence the added ''. */
export type TrailFormValues = Omit<SchemaInput, 'trail_type' | 'difficulty' | 'recommended_season' | 'recommended_start_time'> & {
  trail_type: SchemaInput['trail_type'] | ''
  difficulty: SchemaInput['difficulty'] | ''
  recommended_season: SchemaInput['recommended_season'] | ''
  recommended_start_time: SchemaInput['recommended_start_time'] | ''
}

export const emptyTrailForm: TrailFormValues = {
  name: '',
  mountain_range_id: '',
  trail_type: '',
  difficulty: '',
  length_km: '',
  total_ascent_m: '',
  duration: { hours: '', minutes: '' },
  highest_point_m: '',
  peak_latitude: '',
  peak_longitude: '',
  recommended_season: '',
  recommended_start_time: '',
  group: { min: '', max: '' },
  equipment: '',
  steps: [{ text: '' }],
  image_url: null,
  tags: { is_marked: false, has_water_source: false, has_mountain_hut: false, kid_friendly: false, pets_allowed: false },
}

export function toFormValues(trail: TrailDetail): TrailFormValues {
  const minutes = trail.estimated_duration_min % 60
  return {
    name: trail.name,
    mountain_range_id: String(trail.mountain_range.id),
    trail_type: trail.trail_type,
    difficulty: trail.difficulty,
    length_km: shown(trail.length_km),
    total_ascent_m: shown(trail.total_ascent_m),
    duration: { hours: shown(Math.floor(trail.estimated_duration_min / 60)), minutes: minutes ? shown(minutes) : '' },
    highest_point_m: shown(trail.highest_point_m),
    peak_latitude: shown(trail.peak_latitude),
    peak_longitude: shown(trail.peak_longitude),
    recommended_season: trail.recommended_season,
    recommended_start_time: trail.recommended_start_time,
    group: { min: shown(trail.group_size_min), max: shown(trail.group_size_max) },
    equipment: trail.equipment,
    steps: trail.steps.length > 0 ? trail.steps.map((text) => ({ text })) : [{ text: '' }],
    image_url: trail.image_url,
    tags: { ...trail.tags },
  }
}

/** "43.3958, 22.6772", as copied from a map, → both fields. */
export function parseCoordinatePair(pasted: string): { latitude: string; longitude: string } | null {
  const match = /^\s*(-?\d{1,2}\.\d+)\s*[,;\s]\s*(-?\d{1,3}\.\d+)\s*$/.exec(pasted)
  return match && { latitude: match[1].replace('.', ','), longitude: match[2].replace('.', ',') }
}

/** Every field in the order of the page: the first one with an error gets the focus. */
export const FIELD_ORDER = [
  'name',
  'mountain_range_id',
  'trail_type',
  'difficulty',
  'length_km',
  'total_ascent_m',
  'duration.hours',
  'duration.minutes',
  'highest_point_m',
  'peak_latitude',
  'peak_longitude',
  'recommended_season',
  'recommended_start_time',
  'group.min',
  'group.max',
  'equipment',
  'steps',
  'image_url',
] as const
export type TrailField = (typeof FIELD_ORDER)[number]

export const fieldLabel: Record<TrailField, string> = {
  name: 'Naziv staze',
  mountain_range_id: 'Planinski masiv',
  trail_type: 'Tip staze',
  difficulty: 'Težina',
  length_km: 'Dužina',
  total_ascent_m: 'Ukupan uspon',
  'duration.hours': 'Procenjeno trajanje',
  'duration.minutes': 'Minuti trajanja',
  highest_point_m: 'Najviša tačka',
  peak_latitude: 'Geografska širina',
  peak_longitude: 'Geografska dužina',
  recommended_season: 'Preporučena sezona',
  recommended_start_time: 'Vreme polaska',
  'group.min': 'Najmanja grupa',
  'group.max': 'Najveća grupa',
  equipment: 'Potrebna oprema',
  steps: 'Deonice',
  image_url: 'Fotografija',
}

/** Engine field → form field, with the Serbian text shown when the Engine rejects it. */
export const serverFields: Record<string, { field: TrailField; message: string }> = {
  name: { field: 'name', message: `Proverite naziv (najviše ${NAME_MAX} znakova).` },
  mountain_range_id: { field: 'mountain_range_id', message: 'Izaberite masiv sa liste.' },
  trail_type: { field: 'trail_type', message: 'Izaberite tip staze.' },
  difficulty: { field: 'difficulty', message: 'Izaberite težinu.' },
  length_km: { field: 'length_km', message: 'Dužina mora biti veća od nule.' },
  total_ascent_m: { field: 'total_ascent_m', message: 'Unesite ceo broj metara, 0 ili više.' },
  estimated_duration_min: { field: 'duration.hours', message: 'Proverite trajanje.' },
  highest_point_m: { field: 'highest_point_m', message: 'Unesite ceo broj metara, 0 ili više.' },
  peak_latitude: { field: 'peak_latitude', message: 'Geografska širina ide od −90 do 90.' },
  peak_longitude: { field: 'peak_longitude', message: 'Geografska dužina ide od −180 do 180.' },
  recommended_season: { field: 'recommended_season', message: 'Izaberite sezonu.' },
  recommended_start_time: { field: 'recommended_start_time', message: 'Izaberite vreme polaska.' },
  group_size_min: { field: 'group.min', message: 'Najmanje jedna osoba.' },
  group_size_max: { field: 'group.max', message: 'Mora biti bar koliko i najmanja grupa.' },
  equipment: { field: 'equipment', message: 'Navedite potrebnu opremu.' },
  steps: { field: 'steps', message: 'Svaka deonica mora imati opis.' },
  image_url: { field: 'image_url', message: 'Server nije prihvatio ovu fotografiju. Izaberite drugu.' },
}

export interface OpenField {
  field: TrailField
  message: string
  /** Nothing entered yet, as opposed to a value that is not valid. */
  blank: boolean
}

function isBlank(values: TrailFormValues, field: TrailField): boolean {
  const { duration, group, steps } = values
  if (field === 'steps') return steps.some((s) => s.text.trim() === '') || steps.length === 0
  if (field === 'duration.hours') return duration.hours.trim() === '' && duration.minutes.trim() === ''
  if (field === 'duration.minutes') return false // optional: only ever wrong
  if (field === 'group.min') return group.min.trim() === ''
  if (field === 'group.max') return group.max.trim() === ''
  return (values[field] ?? '').trim() === ''
}

/** Fields that still need an answer, in page order (each once, with its first message). */
export function openFields(values: TrailFormValues): OpenField[] {
  const result = trailFormSchema.safeParse(values)
  if (result.success) return []
  const found = new Map<string, string>()
  for (const issue of result.error.issues) {
    const path = issue.path[0] === 'steps' ? 'steps' : issue.path.join('.')
    if (!found.has(path)) found.set(path, issue.message)
  }
  return FIELD_ORDER.flatMap((field) => (found.has(field) ? [{ field, message: found.get(field)!, blank: isBlank(values, field) }] : []))
}
