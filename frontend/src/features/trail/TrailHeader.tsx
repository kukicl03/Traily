import { Star } from 'lucide-react'
import { Link } from 'react-router'
import { paths } from '../../app/paths'
import { can } from '../../auth/permissions'
import { trailTypeLabel } from '../../i18n/labels'
import { formatDate, formatDecimal, formatInt, plural } from '../../lib/format'
import type { TrailDetail } from '../../types/api'
import { DifficultyBadge } from '../../components/trail/Difficulty'
import { TrailStats } from '../../components/trail/TrailStats'
import { Avatar } from '../../components/ui/Avatar'
import { trailsUrl } from '../trails/filters'
import { OwnerActions } from './OwnerActions'
import { TrailActions } from './TrailActions'

/** Names may have 200 characters; past this length they step down a size. */
const LONG_NAME = 60

const quietLink = 'underline decoration-paper/40 underline-offset-4 transition-colors hover:decoration-paper'

/** Everything needed to decide about the trail: what it is, how hard, and by whom. */
export function TrailHeader({ trail, onRecord }: { trail: TrailDetail; onRecord: () => void }) {
  const { author } = trail
  const size = trail.name.length > LONG_NAME ? 'text-[30px] md:text-h2-sm' : 'text-h2-sm md:text-[64px]'

  return (
    <>
      <nav aria-label="Putanja">
        <ol className="flex flex-wrap items-center gap-x-2 text-small text-paper/75">
          <li>
            <Link to={paths.trails} className={`inline-flex min-h-11 items-center ${quietLink}`}>
              Staze
            </Link>
          </li>
          <li aria-hidden>/</li>
          <li>
            <Link
              to={trailsUrl(paths.trails, { mountain_range_id: String(trail.mountain_range.id) })}
              className={`inline-flex min-h-11 items-center ${quietLink}`}
            >
              {trail.mountain_range.name}
            </Link>
          </li>
        </ol>
      </nav>

      <h1 className={`display mt-3 leading-[1.02] wrap-break-word text-paper md:mt-5 ${size}`}>{trail.name}</h1>

      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-paper/80">
        <DifficultyBadge value={trail.difficulty} onDark />
        <span>{trailTypeLabel[trail.trail_type]}</span>
        {trail.average_rating === null ? (
          <span>Još nema ocena</span>
        ) : (
          <a href="#komentari" className={`tnum inline-flex min-h-11 items-center gap-1.5 md:min-h-0 ${quietLink}`}>
            <Star aria-hidden className="size-4 fill-lime text-lime" />
            <span className="sr-only">Prosečna ocena </span>
            <span>
              <span className="font-bold text-paper">{formatDecimal(trail.average_rating)}</span> (
              {formatInt(trail.rating_count)} {plural(trail.rating_count, 'ocena', 'ocene', 'ocena')})
            </span>
          </a>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-small text-paper/80">
        <div className="flex items-center gap-3">
          <Avatar user={author} size={40} />
          <p>
            {can.editTrail(trail) ? 'Vaša staza, ' : 'Autor '}
            <Link to={paths.author(author.id)} className={`py-1 font-semibold text-paper ${quietLink}`}>
              {author.first_name} {author.last_name}
            </Link>
            <span className="block text-caption text-paper/70">Ažurirano {formatDate(trail.updated_at)}</span>
          </p>
        </div>
        {can.editTrail(trail) && <OwnerActions trail={trail} />}
      </div>

      <div className="mt-7">
        <TrailActions trail={trail} onRecord={onRecord} />
      </div>

      <div className="mt-8">
        <TrailStats trail={trail} size="medium" tone="forest" />
      </div>
    </>
  )
}
