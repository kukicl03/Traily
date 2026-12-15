// Rating and comments (API.md §6). Everyone reads; a signed-in user rates, writes a comment and
// deletes their own (`can.manageOwn`). The contract has no editing of comments.
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Suspense, useState } from 'react'
import { MessageSquarePlus, Star, Trash2 } from 'lucide-react'
import { useLocation } from 'react-router'
import { isApiError } from '../../api/errors'
import { can } from '../../auth/permissions'
import { loginUrl } from '../../auth/redirect'
import { useAuth } from '../../auth/useAuth'
import { errorMessage } from '../../i18n/errors'
import { formatDate, formatDecimal, formatInt, plural } from '../../lib/format'
import type { Comment, TrailDetail } from '../../types/api'
import { EmptyState } from '../../components/feedback/EmptyState'
import { QueryState } from '../../components/feedback/QueryState'
import { LoadingRegion, Skeleton, SkeletonText } from '../../components/feedback/Skeleton'
import { SuccessStatus } from '../../components/feedback/SuccessStatus'
import { Avatar } from '../../components/ui/Avatar'
import { Button, ButtonLinkTo } from '../../components/ui/Button'
import { ConfirmDialog } from '../../components/ui/Dialog'
import { Pagination } from '../../components/ui/Pagination'
import { SectionHeading } from '../../components/ui/SectionHeading'
import { lazyForm } from '../../lib/lazyForm'
import { commentDraft, readDraft } from '../../lib/useUnsavedGuard'
import { useDeleteComment } from '../trails/mutations'
import { trailCommentsQuery } from '../trails/queries'
import { RatingControl } from './RatingControl'
import { UserPhoto } from './UserPhoto'
import { usePagedList } from './usePagedList'

const { Form: CommentForm, usePreload } = lazyForm(() => import('./CommentForm').then((m) => m.CommentForm))

function RatingSummary({ trail }: { trail: TrailDetail }) {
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
      <div className="mt-5 border-t border-line pt-5">
        <RatingControl trail={trail} />
      </div>
    </div>
  )
}

function CommentItem({ comment, onDelete }: { comment: Comment; onDelete?: () => void }) {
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
        {onDelete && (
          <Button
            variant="tertiary"
            className="mt-2 -ml-2 text-small"
            icon={<Trash2 aria-hidden className="size-4" />}
            aria-label={`Obriši komentar „${comment.title}“`}
            onClick={onDelete}
          >
            Obriši
          </Button>
        )}
      </article>
    </li>
  )
}

export function TrailComments({ trail }: { trail: TrailDetail }) {
  const { status, user } = useAuth()
  const { pathname } = useLocation()
  const { page, changePage, top } = usePagedList()
  usePreload()
  const [opened, setOpened] = useState(false)
  // Back from the login page with an unfinished comment: the form is open again.
  const [unfinished, setUnfinished] = useState(() => readDraft(commentDraft(user?.id, trail.id)) !== null)
  const writing = status === 'authenticated' && (opened || unfinished)
  const [notice, setNotice] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<Comment | null>(null)
  const remove = useDeleteComment(trail.id)
  const query = useQuery({ ...trailCommentsQuery(trail.id, page), placeholderData: keepPreviousData })

  const closeForm = () => {
    setOpened(false)
    setUnfinished(false)
  }
  const finish = (text: string, toPage: number) => {
    setNotice(text)
    // After a dialog has closed: behind it the page is inert and takes no focus.
    window.setTimeout(() => changePage(toPage))
  }
  const confirmDelete = () => {
    if (!deleting) return
    remove.mutate(deleting.id, {
      onSuccess: () => {
        setDeleting(null)
        // The last comment of the last page: show the page before it.
        finish('Komentar je obrisan.', query.data?.items.length === 1 && page > 1 ? page - 1 : page)
      },
    })
  }
  const deleteError =
    isApiError(remove.error) && remove.error.code === 'FORBIDDEN'
      ? 'Možete brisati samo svoje komentare.'
      : remove.error && errorMessage(remove.error)

  return (
    <section id="komentari" aria-labelledby="komentari-naslov" className="py-14 md:py-20">
      <div className="wrap">
        <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
          <SectionHeading id="komentari-naslov">Ocene i komentari</SectionHeading>
          {status === 'authenticated'
            ? !writing && (
                <Button
                  variant="primary"
                  icon={<MessageSquarePlus aria-hidden className="size-4" />}
                  onClick={() => {
                    setNotice(null)
                    setOpened(true)
                  }}
                >
                  Ostavi komentar
                </Button>
              )
            : status !== 'restoring' && (
                <ButtonLinkTo to={loginUrl(`${pathname}#komentari`)}>Prijavite se da ostavite komentar</ButtonLinkTo>
              )}
        </div>
        <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-10 md:mt-10 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-16">
          <div className="lg:col-start-2 lg:row-start-1">
            <RatingSummary trail={trail} />
          </div>
          <div
            ref={top}
            tabIndex={-1}
            role="group"
            aria-label="Komentari"
            aria-busy={query.isPlaceholderData}
            className="scroll-mt-28 focus:outline-none lg:col-start-1 lg:row-start-1"
          >
            <SuccessStatus className="mb-6 w-fit">{notice}</SuccessStatus>
            {writing && (
              <Suspense
                fallback={
                  <LoadingRegion label="Učitavamo obrazac…" className="mb-10 grid max-w-[68ch] gap-5">
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-40 w-full" />
                  </LoadingRegion>
                }
              >
                <CommentForm
                  trailId={trail.id}
                  onCancel={() => {
                    closeForm()
                    window.setTimeout(() => top.current?.focus({ preventScroll: true }))
                  }}
                  onSaved={() => {
                    closeForm()
                    finish('Komentar je objavljen.', 1)
                  }}
                />
              </Suspense>
            )}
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
                      <CommentItem
                        key={c.id}
                        comment={c}
                        onDelete={
                          can.manageOwn(user, c)
                            ? () => {
                                remove.reset()
                                setDeleting(c)
                              }
                            : undefined
                        }
                      />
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
      {deleting && (
        <ConfirmDialog
          open
          onClose={() => !remove.isPending && setDeleting(null)}
          onConfirm={confirmDelete}
          title="Brisanje komentara"
          description={
            <>
              Komentar <span className="font-bold wrap-break-word text-ink">„{deleting.title}“</span> biće trajno obrisan.
            </>
          }
          confirmLabel={remove.isPending ? 'Brišemo…' : 'Obriši komentar'}
          pending={remove.isPending}
          error={deleteError ? `Komentar nije obrisan. ${deleteError}` : undefined}
        />
      )}
    </section>
  )
}
