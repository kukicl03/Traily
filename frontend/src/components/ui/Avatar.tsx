import { useState } from 'react'
import { mediaUrl } from '../../lib/media'
import type { UserSummary } from '../../types/api'

/** The profile photograph, or the initials when there is none or it does not load. */
export function Avatar({ user, size = 36 }: { user: Pick<UserSummary, 'first_name' | 'last_name' | 'profile_image_url'>; size?: number }) {
  const style = { width: size, height: size }
  const src = mediaUrl(user.profile_image_url)
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  if (src && src !== failedSrc) {
    return (
      <img
        src={src}
        onError={() => setFailedSrc(src)}
        alt=""
        width={size}
        height={size}
        style={style}
        loading="lazy"
        className="shrink-0 rounded-full object-cover"
      />
    )
  }
  return (
    <span
      aria-hidden
      style={style}
      className={`grid shrink-0 place-items-center rounded-full bg-stone text-forest ring-1 ring-forest/15 ${size < 80 ? 'text-caption font-bold' : 'display text-[40px]'}`}
    >
      {user.first_name[0]}
      {user.last_name[0]}
    </span>
  )
}
