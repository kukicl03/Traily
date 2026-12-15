// Rating summary and comments (API.md §6). Read only: the comment form plugs in through `action`,
// the rating control through `ratingAction` (with `can.rateTrail`).
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Star } from 'lucide-react'
import type { ReactNode } from 'react'
import { formatDate, formatDecimal, formatInt, plural } from '../../lib/format'
import type { Comment, TrailDetail } from '../../types/api'
import { EmptyState } from '../../components/feedback/EmptyState'
import { QueryState } from '../../components/feedback/QueryState'
import { LoadingRegion, SkeletonText } from '../../components/feedback/Skeleton'
import { Avatar } from '../../components/ui/Avatar'
import { Pagination } from '../../components/ui/Pagination'
import { SectionHeading } from '../../components/ui/SectionHeading'
import { trailCommentsQuery } from '../trails/queries'
import { UserPhoto } from './UserPhoto'
import { usePagedList } from './usePagedList'

function RatingSummary({ trail, action }: { trail: TrailDetail; action?: ReactNode }) {
  return (
    <div className="border-t-2 border-forest pt-5">
      <h3 className="text-caption font-bold text-forest">Prosečna ocena</h3>
      {trail.average_rating === null ? (
        <p className="mt-2 text-ink-muted">Ovu stazu još niko nije ocenio.</p>
      ) : (
        <>
          <p className="display tnum mt-3 flex items-center gap-3 text-[56px] leading-none text-forest">
            {formatDecimal(trail.average_rating)}
            <Star aria-hidden className="size-8 fill-forest" />
          </p>
          <p className="tnum mt-3 text-small text-ink-muted">
            Najviša je 5. Ukupno {formatInt(trail.rating_count)} {plural(trail.rating_count, 'ocena', 'ocene', 'ocena')}.
          </p>
        </>
      )}
      {trail.my_rating !== null && (
        <p className="tnum mt-3 border-t border-line pt-3 text-small">
          Vaša ocena: <span className="font-bold">{trail.my_rating}</span>
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

function CommentItem({ comment }: { comment: Comment }) {
  const name = `${comment.user.first_name} ${comment.user.last_name}`
  return (
    <li className="py-7 first:pt-0">
      <article aria-labelledby={`komentar-${comment.id}`}>
        <h3 id={`komentar-${comment.id}`} className="display text-[24px] leading-[1.15] wrap-break-word text-forest">
          {comment.title}
        </h3>
        <div className="mt-3 flex items-center gap-2.5 text-caption text-ink-muted">
          <Avatar user={comment.user} size={32} />
          <p className="min-w-0 wrap-break-word">
            <span className="font-bold text-ink">{name}</span>, {formatDate(comment.created_at)}
          </p>
        </div>
        <p className="mt-3 max-w-[68ch] wrap-break-word whitespace-pre-line">{comment.text}</p>
        <UserPhoto
          url={comment.image_url}
          label={`Fotografija uz komentar „${comment.title}“, ${name}`}
          className="mt-4 aspect-[3/2] w-full max-w-[420px]"
        />
      </article>
    </li>
  )
}

interface TrailCommentsProps {
  trail: TrailDetail
  action?: ReactNode
  ratingAction?: ReactNode
}

export function TrailComments({ trail, action, ratingAction }: TrailCommentsProps) {
  const { page, changePage, top } = usePagedList()
  const query = useQuery({ ...trailCommentsQuery(trail.id, page), placeholderData: keepPreviousData })

  return (
    <section id="komentari" aria-labelledby="komentari-naslov" className="py-14 md:py-20">
      <div className="wrap">
        <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
          <SectionHeading id="komentari-naslov">Ocene i komentari</SectionHeading>
          {action}
        </div>
        <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-10 md:mt-10 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-16">
          <div className="lg:col-start-2 lg:row-start-1">
            <RatingSummary trail={trail} action={ratingAction} />
          </div>
          <div
            ref={top}
            tabIndex={-1}
            role="group"
            aria-label="Komentari"
            aria-busy={query.isPlaceholderData}
            className="focus:outline-none lg:col-start-1 lg:row-start-1"
          >
            <QueryState
              query={query}
              feature="Komentari"
              errorTitle="Komentari nisu učitani"
              headingLevel={3}
              loading={
                <LoadingRegion label="Učitavamo komentare…" className="flex flex-col gap-8">
                  <SkeletonText lines={4} />
                  <SkeletonText lines={4} />
                </LoadingRegion>
              }
              isEmpty={(data) => data.total === 0}
              empty={
                <EmptyState title="Još nema komentara" headingLevel={3}>
                  Iskustva planinara koji pređu ovu stazu pojaviće se ovde.
                </EmptyState>
              }
            >
              {(data) => (
                <>
                  <ul className={`divide-y divide-line transition-opacity ${query.isPlaceholderData ? 'opacity-60' : ''}`}>
                    {data.items.map((c) => (
                      <CommentItem key={c.id} comment={c} />
                    ))}
                  </ul>
                  <Pagination
                    page={page}
                    perPage={data.per_page}
                    total={data.total}
                    onPageChange={changePage}
                    label="Strane komentara"
                  />
                </>
              )}
            </QueryState>
          </div>
        </div>
      </div>
    </section>
  )
}
