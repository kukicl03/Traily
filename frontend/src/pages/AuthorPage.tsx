// `/autori/:id` (public, SPEC §3.8). One large figure, the highest summit, on the Forest band; the
// author's trails below as a register. The route returns every trail at once, so paging is local.
import { useQuery } from '@tanstack/react-query'
import { Star } from 'lucide-react'
import { useParams } from 'react-router'
import { isApiError } from '../api/errors'
import { paths } from '../app/paths'
import { useAuth } from '../auth/useAuth'
import { EmptyState } from '../components/feedback/EmptyState'
import { ErrorState } from '../components/feedback/ErrorState'
import { PageMessage } from '../components/feedback/PageMessage'
import { LoadingRegion, Skeleton } from '../components/feedback/Skeleton'
import { TrailRow } from '../components/trail/TrailCard'
import { Avatar } from '../components/ui/Avatar'
import { ButtonLinkTo } from '../components/ui/Button'
import { ContourField } from '../components/ui/ContourField'
import { Pagination } from '../components/ui/Pagination'
import { SectionHeading } from '../components/ui/SectionHeading'
import { HighestPeak } from '../features/authors/HighestPeak'
import { authorQuery } from '../features/authors/queries'
import { usePagedList } from '../features/trail/usePagedList'
import { formatDate, formatDecimal, formatInt, plural } from '../lib/format'
import type { AuthorProfile } from '../types/api'

const PER_PAGE = 12

function NoProfile() {
  return (
    <>
      <title>Profil ne postoji – Traily</title>
      <PageMessage
        kicker="404"
        title="Ovaj profil ne postoji"
        action={
          <ButtonLinkTo to={paths.trails} variant="primary">
            Otvori registar staza
          </ButtonLinkTo>
        }
      >
        Autor je uklonjen, ili korisnik nije autor staza pa nema javni profil.
      </PageMessage>
    </>
  )
}

function Profile({ profile }: { profile: AuthorProfile }) {
  const { user } = useAuth()
  const { page, changePage, top } = usePagedList()
  const { author, trails } = profile
  const name = `${author.first_name} ${author.last_name}`
  const own = user?.id === author.id

  return (
    <article>
      <title>{`${name} – Traily`}</title>
      <header className="relative overflow-hidden bg-forest">
        <ContourField
          seed={author.id + 40}
          levels={20}
          stroke="var(--color-lime)"
          opacity={0.16}
          className="absolute -top-32 right-0 h-[760px] w-[1240px] translate-x-1/3"
        />
        <div className="wrap relative grid grid-cols-[minmax(0,1fr)] gap-12 py-12 md:py-20 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-20">
          <div className="min-w-0">
            <Avatar user={author} size={96} />
            <h1 className="display mt-6 text-h2-sm leading-[1] wrap-break-word text-paper md:text-[72px]">{name}</h1>
            <p className="mt-4 text-lead text-paper/80">
              {author.country}, na Traily-ju od {formatDate(profile.joined_at)}
            </p>
            <dl className="mt-8 flex flex-wrap gap-x-12 gap-y-5 border-t border-paper/20 pt-5">
              <div>
                <dt className="text-caption font-semibold text-paper/75">Objavljene staze</dt>
                <dd className="display tnum mt-1 text-[40px] leading-none text-paper">{formatInt(profile.trails_count)}</dd>
              </div>
              <div>
                <dt className="text-caption font-semibold text-paper/75">Prosečna ocena staza</dt>
                {profile.average_rating === null ? (
                  <dd className="mt-2 text-paper/80">Još nema ocena</dd>
                ) : (
                  <dd className="display tnum mt-1 flex items-center gap-2 text-[40px] leading-none text-paper">
                    {formatDecimal(profile.average_rating)}
                    <Star aria-hidden className="size-6 fill-lime text-lime" />
                  </dd>
                )}
              </div>
            </dl>
          </div>
          <HighestPeak peak={profile.highest_peak} tone="forest" />
        </div>
      </header>

      <section aria-labelledby="staze-autora" className="wrap py-14 md:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading id="staze-autora">Staze autora</SectionHeading>
          {own && <ButtonLinkTo to={paths.myTrails}>Uredi svoje staze</ButtonLinkTo>}
        </div>
        <div ref={top} tabIndex={-1} role="group" aria-label="Staze autora" className="mt-8 scroll-mt-28 focus:outline-none">
          {trails.length === 0 ? (
            <EmptyState title="Još nema objavljenih staza" headingLevel={3}>
              Kada {own ? 'objavite prvu stazu' : 'autor objavi prvu stazu'}, pojaviće se ovde.
            </EmptyState>
          ) : (
            <>
              <p className="tnum border-b border-line pb-3 font-bold text-forest">
                {formatInt(trails.length)} {plural(trails.length, 'staza', 'staze', 'staza')}
              </p>
              <ul className="divide-y divide-line">
                {trails.slice((page - 1) * PER_PAGE, page * PER_PAGE).map((t) => (
                  <li key={t.id}>
                    <TrailRow trail={t} />
                  </li>
                ))}
              </ul>
              <Pagination page={page} perPage={PER_PAGE} total={trails.length} onPageChange={changePage} label="Strane staza autora" />
            </>
          )}
        </div>
      </section>
    </article>
  )
}

function Author({ id }: { id: number }) {
  // A session change clears the cache; reading the session renders the page again (see TrailPage).
  useAuth()
  const query = useQuery(authorQuery(id))
  if (query.data) return <Profile profile={query.data} />
  if (query.isPending)
    return (
      <LoadingRegion label="Učitavamo profil autora…">
        <div className="bg-forest">
          <div className="wrap flex flex-col gap-6 py-12 md:py-20">
            <Skeleton on="forest" className="size-24 rounded-full" />
            <Skeleton on="forest" className="h-16 w-[480px] max-w-full" />
            <Skeleton on="forest" className="h-24 w-full max-w-xl" />
          </div>
        </div>
        <div className="wrap flex flex-col gap-4 py-14">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      </LoadingRegion>
    )
  if (isApiError(query.error) && query.error.code === 'NOT_FOUND') return <NoProfile />
  return (
    <div className="wrap py-20 md:py-28">
      <title>Profil nije učitan – Traily</title>
      <h1 className="sr-only">Profil autora</h1>
      <ErrorState error={query.error} onRetry={() => void query.refetch()} title="Profil nije učitan" feature="Profil autora" />
    </div>
  )
}

export default function AuthorPage() {
  const { id = '' } = useParams()
  // Anything but a positive whole number can never be an author, so the Engine is not asked.
  if (!/^[1-9]\d{0,8}$/.test(id)) return <NoProfile />
  return <Author key={id} id={Number(id)} />
}
