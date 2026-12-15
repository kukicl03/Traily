import { useMemo } from 'react'
import { formatDuration, formatInt, formatKm, plural } from '../../lib/format'
import type { Transit } from '../../types/api'

function totals(transits: Transit[]) {
  const km = transits.reduce((sum, t) => sum + t.distance_km, 0)
  const minutes = transits.reduce((sum, t) => sum + t.duration_minutes, 0)
  const trails = new Set(transits.map((t) => t.trail_id)).size
  return { count: transits.length, km, minutes, trails }
}

/** One sentence about the whole journal; the caller must have every crossing, not one page. */
export function JournalTotals({ transits, className }: { transits: Transit[]; className: string }) {
  const { count, km, minutes, trails } = useMemo(() => totals(transits), [transits])
  return (
    <p className={`display tnum leading-[1.2] text-balance text-forest ${className}`}>
      {formatInt(count)} {plural(count, 'prelazak', 'prelaska', 'prelazaka')} na {formatInt(trails)}{' '}
      {plural(trails, 'stazi', 'staze', 'staza')}, ukupno {formatKm(km)}&nbsp;km i&nbsp;{formatDuration(minutes).replaceAll(' ', '\u00a0')}.
    </p>
  )
}
