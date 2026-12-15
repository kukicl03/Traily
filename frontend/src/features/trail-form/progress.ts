import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import type { TrailInput } from '../../types/api'
import { openFields } from './schema'
import type { OpenField, TrailField, TrailFormValues } from './schema'

export interface SectionInfo {
  id: string
  title: string
  fields: readonly TrailField[]
}

/** The page in order; the numbers shown are these positions. */
export const sections = {
  basics: { id: 'osnovno', title: 'Osnovne informacije', fields: ['name', 'mountain_range_id', 'trail_type', 'difficulty'] },
  figures: {
    id: 'karakteristike',
    title: 'Karakteristike staze',
    fields: ['length_km', 'total_ascent_m', 'duration.hours', 'duration.minutes'],
  },
  summit: { id: 'najvisa-tacka', title: 'Najviša tačka i koordinate', fields: ['highest_point_m', 'peak_latitude', 'peak_longitude'] },
  planning: {
    id: 'planiranje',
    title: 'Planiranje i oprema',
    fields: ['recommended_season', 'recommended_start_time', 'group.min', 'group.max', 'equipment'],
  },
  route: { id: 'ruta', title: 'Ruta po deonicama', fields: ['steps'] },
  extras: { id: 'fotografija', title: 'Fotografija i oznake', fields: ['image_url'] },
  review: { id: 'pregled', title: 'Pregled', fields: [] },
} as const satisfies Record<string, SectionInfo>

export const sectionOrder: SectionInfo[] = Object.values(sections)

export const useTrailForm = () => useFormContext<TrailFormValues, unknown, TrailInput>()

/** Current values and the fields still waiting for an answer; typing never waits for this. */
export function useProgress() {
  const { control } = useTrailForm()
  const values = useDeferredValue(useWatch({ control }) as TrailFormValues)
  return useMemo(() => ({ values, open: openFields(values) }), [values])
}

/** What a section still needs. `done` earns the checkmark. */
export function sectionState({ id, fields }: SectionInfo, values: TrailFormValues, open: OpenField[]): { done: boolean; note: string } {
  const own = open.filter((o) => fields.includes(o.field))
  const blank = own.filter((o) => o.blank).length
  if (blank > 0) return { done: false, note: `još ${blank}` }
  if (own.length > 0) return { done: false, note: 'proverite unos' }
  // Nothing here is required, so an untouched section is "opciono", not finished.
  if (id === sections.extras.id && values.image_url === null && !Object.values(values.tags).some(Boolean))
    return { done: false, note: 'opciono' }
  if (id === sections.review.id) return open.length === 0 ? { done: true, note: 'sve je spremno' } : { done: false, note: '' }
  return { done: true, note: 'popunjeno' }
}

/** A third of the way down the window. */
const READING_LINE = 0.33

/** The section being read: the last one whose top crossed the reading line, or the first one. */
export function useCurrentSection(): string {
  const [current, setCurrent] = useState(sectionOrder[0].id)
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return
    const elements = sectionOrder.map(({ id }) => document.getElementById(id)).filter((el) => el !== null)
    // Measured rather than read from the entries: a jump to the top leaves no section on the line.
    const measure = () => {
      const line = window.innerHeight * READING_LINE + 1
      setCurrent((elements.findLast((el) => el.getBoundingClientRect().top <= line) ?? elements[0]).id)
    }
    const observer = new IntersectionObserver(measure, { rootMargin: `-${READING_LINE * 100}% 0px -${100 - READING_LINE * 100}% 0px` })
    for (const element of elements) observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return current
}
