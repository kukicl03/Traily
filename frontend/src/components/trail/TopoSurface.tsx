import { useMemo } from 'react'
import { contourPath, rng } from '../../lib/contours'

/**
 * Stand-in for a trail without a photograph (DESIGN.md, Photography): contour lines drawn from
 * the trail's own values. The seed (trail id) fixes the shape; the peak height sets the density.
 */
interface TopoSurfaceProps {
  seed: number
  highestPointM: number
  rangeName: string
  className?: string
}

export function TopoSurface({ seed, highestPointM, rangeName, className = '' }: TopoSurfaceProps) {
  const paths = useMemo(() => {
    const rand = rng(seed)
    const cx = 160 + rand() * 120
    const cy = 70 + rand() * 50
    const wobble = [0.08 + rand() * 0.08, 0.05 + rand() * 0.06, 0.02 + rand() * 0.03]
    const phase = [rand() * 6, rand() * 6, rand() * 6]
    const levels = Math.round(8 + (highestPointM / 2200) * 10)
    return Array.from({ length: levels }, (_, i) => contourPath(cx, cy, 10 + i * 17, wobble, phase))
  }, [seed, highestPointM])

  return (
    <div className={`relative overflow-hidden bg-stone ${className}`}>
      <svg viewBox="0 0 400 225" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden>
        {paths.map((d, i) => (
          <path
            key={i}
            d={d}
            fill="none"
            stroke="var(--color-forest)"
            strokeOpacity={i % 5 === 0 ? 0.42 : 0.2}
            strokeWidth={i % 5 === 0 ? 1.4 : 0.9}
          />
        ))}
      </svg>
      <p className="absolute bottom-3 left-3 text-caption font-bold text-forest">{rangeName}</p>
    </div>
  )
}
