/**
 * Traily mark: a summit drawn as one contour line, with the blaze-dot of a marked trail at the top.
 * Forest disc, lime line, so it reads on paper and on the forest band alike.
 */
export function LogoMark({ size = 32, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className={className}>
      <circle cx="16" cy="16" r="16" fill="var(--color-forest)" />
      <path
        d="M5.5 23.5 12 14l3.2 4.2L20 10.5l6.5 13"
        fill="none"
        stroke="var(--color-lime)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M9.5 23.5h13" stroke="var(--color-lime)" strokeOpacity="0.45" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="20" cy="6.6" r="1.7" fill="var(--color-lime)" />
    </svg>
  )
}

/** Mark plus wordmark. `tone` follows the ground it sits on. */
export function Logo({ tone = 'ink', size = 32 }: { tone?: 'ink' | 'paper'; size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark size={size} />
      <span
        translate="no"
        className={`font-serif text-[25px] leading-none font-semibold tracking-[-0.035em] ${tone === 'paper' ? 'text-paper' : 'text-forest'}`}
        style={{ fontVariationSettings: '"opsz" 72' }}
      >
        Traily
      </span>
    </span>
  )
}
