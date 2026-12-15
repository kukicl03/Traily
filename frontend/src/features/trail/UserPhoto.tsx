import { useState } from 'react'
import { mediaUrl } from '../../lib/media'

/** An optional photograph from a comment or a crossing; opens in full. Nothing when missing or broken. */
export function UserPhoto({ url, label, className }: { url: string | null; label: string; className: string }) {
  const src = mediaUrl(url)
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  if (!src || src === failedSrc) return null
  return (
    <a href={src} target="_blank" rel="noopener noreferrer" className={`group block overflow-hidden rounded-tag bg-stone ${className}`}>
      <img
        src={src}
        onError={() => setFailedSrc(src)}
        alt={label}
        width={960}
        height={640}
        loading="lazy"
        decoding="async"
        className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
      />
      <span className="sr-only"> (otvara se u novoj kartici)</span>
    </a>
  )
}
