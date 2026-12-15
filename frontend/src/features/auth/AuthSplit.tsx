// Split layout for the auth pages (DESIGN.md §12): the form on Paper on the left (max 440 px),
// a trail photograph 4:5 on the right from 1024 px. No overlay, no caption (credit: footer).
import type { ReactNode } from 'react'
import { authPhoto } from '../../content/photos'

interface AuthSplitProps {
  title: string
  lead: ReactNode
  children: ReactNode
  /** Keep the photo in view while a long form scrolls (registration). */
  stickyPhoto?: boolean
}

export function AuthSplit({ title, lead, children, stickyPhoto = false }: AuthSplitProps) {
  return (
    <div className="wrap grid gap-12 py-12 md:py-16 lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)] lg:gap-16 lg:py-20 xl:gap-24">
      <div className="w-full max-w-[440px]">
        <h1 className="display text-h2-sm leading-[1.02] text-forest md:text-h2">{title}</h1>
        <p className="mt-4 text-lead text-ink-muted">{lead}</p>
        <div className="mt-10">{children}</div>
      </div>
      <div className="hidden lg:block">
        <div className={stickyPhoto ? 'sticky top-[100px]' : undefined}>
          <img
            src={authPhoto.src}
            alt={authPhoto.alt}
            width={authPhoto.width}
            height={authPhoto.height}
            loading="lazy"
            decoding="async"
            className="ml-auto aspect-[4/5] w-full max-w-[560px] rounded-tag object-cover"
          />
        </div>
      </div>
    </div>
  )
}
