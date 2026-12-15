import { formatInt } from '../../lib/format'

/**
 * Visinski lenjir (DESIGN.md signature element): an altitude scale built only from
 * `highest_point_m` and `total_ascent_m`. No elevation profile exists in the API.
 */
export function AltitudeRuler({
  highestPointM,
  totalAscentM,
  tone = 'paper',
}: {
  highestPointM: number
  totalAscentM: number
  tone?: 'paper' | 'forest'
}) {
  const dark = tone === 'forest'
  const top = Math.ceil((highestPointM + 150) / 500) * 500
  const pct = (m: number) => `${(1 - m / top) * 100}%`
  const ticks = Array.from({ length: top / 500 + 1 }, (_, i) => i * 500)
  const bandTop = highestPointM
  const bandBottom = Math.max(0, highestPointM - totalAscentM)
  const muted = dark ? 'text-paper/65' : 'text-ink-muted'

  return (
    <figure className="w-full max-w-[280px]">
      <div
        role="img"
        aria-label={`Najviša tačka ${formatInt(highestPointM)} m, ukupan uspon ${formatInt(totalAscentM)} m`}
        className="relative h-72 select-none"
      >
        <div aria-hidden className={`absolute inset-y-0 left-[60px] w-px ${dark ? 'bg-paper/25' : 'bg-line'}`} />
        {ticks.map((t) => (
          <div key={t} aria-hidden className="absolute left-0 flex w-[68px] -translate-y-1/2 items-center gap-2" style={{ top: pct(t) }}>
            <span className={`tnum w-[48px] text-right text-caption ${muted}`}>{formatInt(t)}</span>
            <span className={`h-px w-3 ${dark ? 'bg-paper/40' : 'bg-field'}`} />
          </div>
        ))}
        <div
          aria-hidden
          className={`absolute left-[56px] w-[9px] rounded-tag ${dark ? 'bg-lime/35' : 'bg-forest/20'}`}
          style={{ top: pct(bandTop), bottom: `${(bandBottom / top) * 100}%` }}
        />
        <div aria-hidden className="absolute left-[56px] flex -translate-y-1/2 items-center" style={{ top: pct(highestPointM) }}>
          <span className={`block size-[9px] rotate-45 ${dark ? 'bg-lime' : 'bg-forest'}`} />
        </div>
        <div aria-hidden className="absolute left-[84px] -translate-y-1/2" style={{ top: pct(highestPointM) }}>
          <p className={`tnum text-body leading-tight font-bold ${dark ? 'text-paper' : 'text-ink'}`}>{formatInt(highestPointM)} m</p>
          <p className={`text-caption ${muted}`}>najviša tačka</p>
        </div>
        <div
          aria-hidden
          className="absolute left-[84px] -translate-y-1/2"
          style={{ top: `calc(${pct((bandTop + bandBottom) / 2)} + 22px)` }}
        >
          <p className={`tnum text-body leading-tight font-bold ${dark ? 'text-lime' : 'text-forest'}`}>+{formatInt(totalAscentM)} m</p>
          <p className={`text-caption ${muted}`}>ukupan uspon</p>
        </div>
      </div>
      {/* The band starts at "highest point minus ascent", which is not where the trail starts. */}
      <figcaption className={`mt-4 text-caption ${muted}`}>Visinska skala, ne profil staze.</figcaption>
    </figure>
  )
}
