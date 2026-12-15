import type { ReactNode } from 'react'

/** Section h2 on light grounds: Fraunces display, 40 px on phones, 52 px from 768 px (DESIGN.md, Typography). */
export function SectionHeading({ id, children, className = '' }: { id: string; children: ReactNode; className?: string }) {
  return (
    <h2 id={id} className={`display text-h2-sm leading-[1.02] text-forest md:text-h2 ${className}`}>
      {children}
    </h2>
  )
}
