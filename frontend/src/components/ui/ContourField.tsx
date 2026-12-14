import { useMemo } from 'react'
import { contourPath, rng } from '../../lib/contours'

/**
 * Decorative topographic contours behind a section. Same generator as TopoSurface, drawn thin
 * and faint so text on top stays at full contrast.
 */
export function ContourField({
  seed,
  levels = 14,
  className = '',
  stroke = 'var(--color-moss)',
  opacity = 0.32,
}: {
  seed: number
  levels?: number
  className?: string
  stroke?: string
  opacity?: number
}) {
  const paths = useMemo(() => {
    const rand = rng(seed)
    const wobble = [0.1 + rand() * 0.06, 0.05 + rand() * 0.05, 0.02 + rand() * 0.03]
    const phase = [rand() * 6, rand() * 6, rand() * 6]
    return Array.from({ length: levels }, (_, i) => contourPath(200, 112, 8 + i * 15, wobble, phase))
  }, [seed, levels])

  return (
    <svg viewBox="0 0 400 225" preserveAspectRatio="xMidYMid slice" aria-hidden className={`pointer-events-none ${className}`}>
      {paths.map((d, i) => (
        <path
          key={i}
          d={d}
          fill="none"
          stroke={stroke}
          strokeOpacity={i % 4 === 0 ? opacity : opacity * 0.55}
          strokeWidth={i % 4 === 0 ? 0.9 : 0.6}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  )
}
