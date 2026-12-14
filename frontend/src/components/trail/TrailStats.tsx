import { formatDuration, formatInt, formatKm } from '../../lib/format'

interface StatsInput {
  length_km: number
  total_ascent_m: number
  highest_point_m: number
  estimated_duration_min: number
}

/** The four trail figures, always in the same order (DESIGN.md principle 1). */
export function TrailStats({
  trail,
  size = 'compact',
  tone = 'paper',
}: {
  trail: StatsInput
  size?: 'compact' | 'large'
  tone?: 'paper' | 'forest'
}) {
  const items = [
    { label: 'Dužina', value: formatKm(trail.length_km), unit: 'km' },
    { label: 'Uspon', value: `+${formatInt(trail.total_ascent_m)}`, unit: 'm' },
    { label: 'Najviša tačka', value: formatInt(trail.highest_point_m), unit: 'm' },
    { label: 'Trajanje', value: formatDuration(trail.estimated_duration_min), unit: '' },
  ]

  if (size === 'large') {
    const dark = tone === 'forest'
    return (
      <dl className={`grid grid-cols-2 gap-y-6 border-t pt-5 md:grid-cols-4 ${dark ? 'border-paper/20' : 'border-line'}`}>
        {items.map((s) => (
          <div key={s.label} className="min-w-0 pr-4">
            <dt className={`text-caption font-semibold ${dark ? 'text-paper/70' : 'text-ink-muted'}`}>{s.label}</dt>
            <dd className={`display tnum mt-1 text-[40px] leading-none md:text-[48px] ${dark ? 'text-paper' : 'text-forest'}`}>
              {s.value}
              {s.unit && (
                <span className={`ml-1 font-sans text-body font-semibold tracking-normal ${dark ? 'text-lime' : 'text-moss'}`}>
                  {s.unit}
                </span>
              )}
            </dd>
          </div>
        ))}
      </dl>
    )
  }

  return (
    <div className="@container">
      <dl className="tnum grid grid-cols-2 gap-x-3 gap-y-3 text-ink @[22rem]:grid-cols-4">
        {items.map((s) => (
          <div key={s.label} className="min-w-0 border-l-2 border-forest/15 pl-2.5">
            <dt className="truncate text-[12px] font-semibold text-ink-muted">{s.label}</dt>
            <dd className="text-[15px] font-bold whitespace-nowrap text-forest">
              {s.value}
              {s.unit && <span className="ml-0.5 font-semibold text-ink-muted">{s.unit}</span>}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
