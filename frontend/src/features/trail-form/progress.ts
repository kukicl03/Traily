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

/** The section being read: the last one that crossed a line a third of the way down the window. */
export function useCurrentSection(): string {
  const [current, setCurrent] = useState(sectionOrder[0].id)
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(
      (entries) => {
        const entered = entries.find((e) => e.isIntersecting)
        if (entered) setCurrent(entered.target.id)
      },
      { rootMargin: '-33% 0px -67% 0px' },
    )
    for (const { id } of sectionOrder) {
      const section = document.getElementById(id)
      if (section) observer.observe(section)
    }
    return () => observer.disconnect()
  }, [])
  return current
}
