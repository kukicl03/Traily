// Trail discovery state: one typed object, its URL form and its API form.
//
// GET /trails filters by name, range, difficulty and type (docs/API.md §6). Length, ascent and
// duration have no query parameter, so they are applied on the client, and only to a COMPLETE
// result set (see `completeTrailsQuery`), never to one page of it.
import type { Difficulty, TrailListItem, TrailListParams, TrailSort, TrailType } from '../../types/api'
import { difficultyLabel, trailTypeLabel } from '../../i18n/labels'
import { formatInt } from '../../lib/format'

export type RangeKey = 'length' | 'ascent' | 'duration'

/** Canonical decimal strings ("4.5"); '' = no limit. */
export interface NumberRange {
  min: string
  max: string
}

export interface TrailFilters {
  search: string
  mountain_range_id: string
  difficulty: '' | Difficulty
  trail_type: '' | TrailType
  sort: TrailSort
  length: NumberRange
  ascent: NumberRange
  duration: NumberRange
}

interface RangeField {
  key: RangeKey
  label: string
  unit: string
  /** URL parameters are `<param>_od` and `<param>_do`. */
  param: string
  value: (trail: TrailListItem) => number
}

export const rangeFields: readonly RangeField[] = [
  { key: 'length', label: 'Dužina', unit: 'km', param: 'duzina', value: (t) => t.length_km },
  { key: 'ascent', label: 'Uspon', unit: 'm', param: 'uspon', value: (t) => t.total_ascent_m },
  { key: 'duration', label: 'Trajanje', unit: 'h', param: 'trajanje', value: (t) => t.estimated_duration_min / 60 },
]

const noRange: NumberRange = { min: '', max: '' }

export const emptyFilters: TrailFilters = {
  search: '',
  mountain_range_id: '',
  difficulty: '',
  trail_type: '',
  sort: 'rating',
  length: noRange,
  ascent: noRange,
  duration: noRange,
}

const SORTS: readonly TrailSort[] = ['rating', 'favorites', 'newest']

export const sortOptions: { value: TrailSort; label: string }[] = [
  { value: 'rating', label: 'Najbolje ocenjene' },
  { value: 'favorites', label: 'Najviše omiljenih' },
  { value: 'newest', label: 'Najnovije' },
]

/** "4,5" → "4.5"; anything that is not a non-negative number → ''. */
export function normalizeNumber(input: string): string {
  const text = input.trim().replace(',', '.')
  return /^\d{1,6}(\.\d*)?$/.test(text) ? String(Number(text)) : ''
}

const positiveInt = (value: string | null) => (value && /^[1-9]\d{0,8}$/.test(value) ? value : '')

export function parseFilters(params: URLSearchParams): TrailFilters {
  const difficulty = params.get('tezina') ?? ''
  const type = params.get('tip') ?? ''
  const sort = params.get('sort') as TrailSort
  const range = (param: string): NumberRange => ({
    min: normalizeNumber(params.get(`${param}_od`) ?? ''),
    max: normalizeNumber(params.get(`${param}_do`) ?? ''),
  })
  return {
    search: (params.get('q') ?? '').trim(),
    mountain_range_id: positiveInt(params.get('masiv')),
    difficulty: Object.hasOwn(difficultyLabel, difficulty) ? (difficulty as Difficulty) : '',
    trail_type: Object.hasOwn(trailTypeLabel, type) ? (type as TrailType) : '',
    sort: SORTS.includes(sort) ? sort : emptyFilters.sort,
    length: range('duzina'),
    ascent: range('uspon'),
    duration: range('trajanje'),
  }
}

export const parsePage = (params: URLSearchParams) => Number(positiveInt(params.get('strana')) || 1)

/** Defaults are left out, so an unfiltered register is plain `/staze`. */
export function toSearchParams(filters: TrailFilters, page = 1): URLSearchParams {
  const params = new URLSearchParams()
  const set = (key: string, value: string) => value && params.set(key, value)
  set('q', filters.search.trim())
  set('masiv', filters.mountain_range_id)
  set('tezina', filters.difficulty)
  set('tip', filters.trail_type)
  for (const { key, param } of rangeFields) {
    set(`${param}_od`, filters[key].min)
    set(`${param}_do`, filters[key].max)
  }
  if (filters.sort !== emptyFilters.sort) params.set('sort', filters.sort)
  if (page > 1) params.set('strana', String(page))
  return params
}

export function trailsUrl(path: string, filters: Partial<TrailFilters>): string {
  const query = toSearchParams({ ...emptyFilters, ...filters }).toString()
  return query ? `${path}?${query}` : path
}

/** The part of the filters the Engine understands. */
export function toApiParams(filters: TrailFilters): TrailListParams {
  return {
    search: filters.search.trim() || undefined,
    mountain_range_id: filters.mountain_range_id ? Number(filters.mountain_range_id) : undefined,
    difficulty: filters.difficulty || undefined,
    trail_type: filters.trail_type || undefined,
    sort: filters.sort,
  }
}

/** "1500" → "1.500", "4.5" → "4,5". */
const shown = (v: string) => (v.includes('.') ? v.replace('.', ',') : v && formatInt(Number(v)))

const isSet = (r: NumberRange) => r.min !== '' || r.max !== ''

export const hasRanges = (filters: TrailFilters) => rangeFields.some(({ key }) => isSet(filters[key]))

export const isInverted = (r: NumberRange) => r.min !== '' && r.max !== '' && Number(r.min) > Number(r.max)

export function matchesRanges(trail: TrailListItem, filters: TrailFilters): boolean {
  return rangeFields.every(({ key, value }) => {
    const { min, max } = filters[key]
    const v = value(trail)
    return (min === '' || v >= Number(min)) && (max === '' || v <= Number(max))
  })
}

export interface ActiveFilter {
  id: string
  label: string
  /** Patch that removes just this filter. */
  clear: Partial<TrailFilters>
}

export function activeFilters(filters: TrailFilters, rangeName: (id: string) => string | undefined): ActiveFilter[] {
  const out: ActiveFilter[] = []
  if (filters.search) out.push({ id: 'search', label: `„${filters.search}“`, clear: { search: '' } })
  if (filters.mountain_range_id)
    out.push({
      id: 'range',
      label: rangeName(filters.mountain_range_id) ?? 'Izabrani masiv',
      clear: { mountain_range_id: '' },
    })
  if (filters.difficulty)
    out.push({ id: 'difficulty', label: difficultyLabel[filters.difficulty], clear: { difficulty: '' } })
  if (filters.trail_type) out.push({ id: 'type', label: trailTypeLabel[filters.trail_type], clear: { trail_type: '' } })
  for (const { key, label, unit } of rangeFields) {
    const r = filters[key]
    if (!isSet(r)) continue
    const [min, max] = [r.min, r.max].map(shown)
    const span = min && max ? `${min}–${max}` : min ? `od ${min}` : `do ${max}`
    out.push({ id: key, label: `${label}: ${span} ${unit}`, clear: { [key]: noRange } })
  }
  return out
}
