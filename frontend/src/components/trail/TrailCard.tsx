import { useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Heart, Star } from 'lucide-react'
import { useIsFavorite } from '../../api/savedTrails'
import { paths } from '../../app/paths'
import type { TrailListItem } from '../../types/api'
import { difficultyLabel, trailTypeLabel } from '../../i18n/labels'
import { formatDecimal, formatInt } from '../../lib/format'
import { mediaUrl } from '../../lib/media'
import { DifficultyBadge, DifficultyShape } from './Difficulty'
import { TrailStats } from './TrailStats'
import { TopoSurface } from './TopoSurface'

/** The trail's photograph; the topographic surface when there is none or it does not load. */
export function TrailMedia({
  trail,
  className = '',
  alt = '',
  priority = false,
}: {
  trail: Pick<TrailListItem, 'id' | 'image_url' | 'highest_point_m' | 'mountain_range'>
  className?: string
  /** Empty in cards, where the title is the link text; describes the place on the trail page. */
  alt?: string
  /** The main photograph of a page: loaded at once. */
  priority?: boolean
}) {
  const src = mediaUrl(trail.image_url)
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  if (src && src !== failedSrc) {
    return (
      <div className={`overflow-hidden rounded-tag bg-stone ${className}`}>
        <img
          src={src}
          onError={() => setFailedSrc(src)}
          alt={alt}
          width={960}
          height={640}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          decoding="async"
          className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
      </div>
    )
  }
  return (
    <TopoSurface
      seed={trail.id}
      highestPointM={trail.highest_point_m}
      rangeName={trail.mountain_range.name}
      className={`rounded-tag ${className}`}
    />
  )
}

/** Average rating and favourites; the heart is filled when the trail is among the user's own. */
export function RatingInline({ trail }: { trail: TrailListItem }) {
  const favorite = useIsFavorite(trail.id)
  return (
    <p className="tnum flex items-center gap-3 text-caption text-ink-muted">
      {trail.average_rating !== null && (
        <span className="inline-flex items-center gap-1">
          <Star aria-hidden className="size-3.5 fill-forest text-forest" />
          <span className="font-bold text-ink">{formatDecimal(trail.average_rating)}</span>
          <span>
            ({formatInt(trail.rating_count)}
            <span className="sr-only"> ocena</span>)
          </span>
        </span>
      )}
      <span className="inline-flex items-center gap-1">
        <Heart aria-hidden className={`size-3.5 ${favorite ? 'fill-forest text-forest' : ''}`} />
        {formatInt(trail.favorites_count)}
        <span className="sr-only"> dodavanja u omiljene{favorite && ', u vašim omiljenim'}</span>
      </span>
    </p>
  )
}

function Meta({ trail }: { trail: TrailListItem }) {
  return (
    <p className="text-caption font-semibold text-ink-muted">
      {trail.mountain_range.name}, {trailTypeLabel[trail.trail_type].toLowerCase()}
    </p>
  )
}

const titleLink =
  'wrap-break-word underline decoration-transparent decoration-1 underline-offset-[5px] transition-[text-decoration-color] group-hover:decoration-forest after:absolute after:inset-0 focus-visible:outline-none'

interface CardProps {
  trail: TrailListItem
  rank?: number
  /** One quiet control of the list around the card, e.g. "Ukloni"; lies above the card's link. */
  action?: ReactNode
}

/** Large lead card. The whole card is one link; the name is the accessible link text. */
export function TrailCard({ trail, rank, action }: CardProps) {
  return (
    <article className="group relative flex w-full flex-col">
      <div className="relative">
        <TrailMedia trail={trail} className="aspect-[3/2]" />
        <div className="absolute top-4 left-4">
          <DifficultyBadge value={trail.difficulty} onDark />
        </div>
      </div>
      <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-[auto_minmax(0,1fr)] md:gap-6">
        {rank !== undefined && (
          <p aria-hidden className="display hidden text-[64px] leading-[0.8] text-moss md:block">
            {rank}
          </p>
        )}
        <div className="flex min-w-0 flex-col gap-4">
          <div>
            <Meta trail={trail} />
            <h3 className="display mt-1.5 text-[30px] leading-[1.08] text-forest md:text-[36px]">
              <Link to={paths.trail(trail.id)} className={titleLink}>
                {trail.name}
              </Link>
            </h3>
          </div>
          <TrailStats trail={trail} />
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
            <RatingInline trail={trail} />
            <p className="text-caption text-ink-muted">
              Autor:{' '}
              <Link
                to={paths.author(trail.author.id)}
                className="relative z-10 -my-2 inline-block py-2 underline decoration-transparent underline-offset-4 transition-[text-decoration-color] hover:decoration-current"
              >
                {trail.author.first_name} {trail.author.last_name}
              </Link>
            </p>
          </div>
          {action && <div className="relative z-10 w-fit">{action}</div>}
        </div>
      </div>
      <span aria-hidden className="pointer-events-none absolute -inset-2 rounded-ui ring-forest group-has-[h3_a:focus-visible]:ring-2" />
    </article>
  )
}

/** Side card: photo left, figures right. Used next to the lead card. */
export function TrailCardCompact({ trail, rank, action }: CardProps) {
  return (
    <article className="group relative grid grid-cols-[120px_minmax(0,1fr)] gap-4 md:grid-cols-[180px_minmax(0,1fr)] md:gap-6">
      <TrailMedia trail={trail} className="aspect-[4/5]" />
      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <Meta trail={trail} />
          {rank !== undefined && (
            <span aria-hidden className="display text-[32px] leading-none text-moss">
              {rank}
            </span>
          )}
        </div>
        <h3 className="display -mt-1 text-[22px] leading-[1.12] text-forest md:text-[25px]">
          <Link to={paths.trail(trail.id)} className={titleLink}>
            {trail.name}
          </Link>
        </h3>
        <p className="inline-flex items-center gap-1.5 text-caption font-bold text-forest">
          <DifficultyShape value={trail.difficulty} />
          <span>
            <span className="sr-only">Težina: </span>
            {difficultyLabel[trail.difficulty]}
          </span>
        </p>
        <div className="mt-auto hidden md:block">
          <TrailStats trail={trail} />
        </div>
        <RatingInline trail={trail} />
        {action && <div className="relative z-10 w-fit">{action}</div>}
      </div>
      <span aria-hidden className="pointer-events-none absolute -inset-2 rounded-ui ring-forest group-has-[h3_a:focus-visible]:ring-2" />
    </article>
  )
}

/**
 * Register row for search results: on wide screens the figures line up in columns,
 * like a trail register, so trails compare at a glance.
 */
export function TrailRow({ trail, action }: Omit<CardProps, 'rank'>) {
  return (
    <article className="group relative grid grid-cols-[96px_minmax(0,1fr)] gap-x-4 gap-y-4 py-4 md:grid-cols-[128px_minmax(0,1fr)] md:gap-x-6 lg:grid-cols-[128px_minmax(0,1fr)_440px] lg:items-center lg:gap-y-0">
      <TrailMedia trail={trail} className={`aspect-[4/3] ${action ? 'md:row-span-3 md:self-start lg:row-span-2' : 'md:row-span-2 md:self-start lg:row-span-1'}`} />
      <div className="flex min-w-0 flex-col gap-2">
        <Meta trail={trail} />
        <h3 className="display text-[21px] leading-[1.15] text-forest md:text-[24px]">
          <Link to={paths.trail(trail.id)} className={titleLink}>
            {trail.name}
          </Link>
        </h3>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <p className="inline-flex items-center gap-1.5 text-caption font-bold text-forest">
            <DifficultyShape value={trail.difficulty} />
            <span>
              <span className="sr-only">Težina: </span>
              {difficultyLabel[trail.difficulty]}
            </span>
          </p>
          <RatingInline trail={trail} />
        </div>
      </div>
      <div className={`col-span-2 md:col-span-1 md:col-start-2 lg:col-start-3 lg:row-start-1 ${action ? 'lg:row-span-2' : ''}`}>
        <TrailStats trail={trail} />
      </div>
      {action && <div className="relative z-10 col-span-2 -mt-2 w-fit md:col-span-1 md:col-start-2 lg:mt-0 lg:self-start">{action}</div>}
      <span aria-hidden className="pointer-events-none absolute inset-0 rounded-ui ring-forest group-has-[h3_a:focus-visible]:ring-2" />
    </article>
  )
}
