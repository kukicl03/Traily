// `/admin`: the four totals of GET /admin/stats, what waits for a decision, and the way to the report.
import { useQuery } from '@tanstack/react-query'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import type { ReactNode } from 'react'
import { paths } from '../../app/paths'
import { QueryState } from '../../components/feedback/QueryState'
import { LoadingRegion, Skeleton } from '../../components/feedback/Skeleton'
import { Avatar } from '../../components/ui/Avatar'
import { AdminHeading, PartNote } from '../../features/admin/AdminPage'
import { adminRoleRequestsQuery, statsQuery } from '../../features/admin/queries'
import { topAuthorsQuery } from '../../features/authors/queries'
import { formatDate, formatDecimal, formatInt, plural } from '../../lib/format'
import type { AdminStats } from '../../types/api'

const figures: { key: keyof AdminStats; label: string; to?: string }[] = [
  { key: 'users_total', label: 'Korisnici', to: paths.adminUsers },
  { key: 'hikers', label: 'Planinari', to: `${paths.adminUsers}?uloga=hiker` },
  { key: 'authors', label: 'Autori', to: `${paths.adminUsers}?uloga=author` },
  { key: 'trails_total', label: 'Objavljene staze', to: paths.trails },
]
const figureGrid = 'grid grid-cols-2 border-y border-line md:grid-cols-4'
const figureCell = 'border-line px-4 py-5 odd:pl-0 even:border-l nth-[n+3]:border-t md:nth-[n+3]:border-t-0 md:not-first:border-l md:nth-3:pl-4'

function Section({ id, title, link, children }: { id: string; title: string; link: { to: string; label: string }; children: ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 border-b border-line">
        <h2 id={id} className="display py-2 text-[22px] text-forest">
          {title}
        </h2>
        <Link
          to={link.to}
          className="inline-flex min-h-11 items-center gap-1.5 text-small font-semibold text-forest underline decoration-transparent underline-offset-4 hover:decoration-current"
        >
          {link.label}
          <ArrowRight aria-hidden className="size-4" />
        </Link>
      </div>
      {children}
    </section>
  )
}

const SmallLoading = ({ label }: { label: string }) => (
  <LoadingRegion label={label} className="flex flex-col gap-3 py-4">
    <Skeleton className="h-9" />
    <Skeleton className="h-9" />
  </LoadingRegion>
)

function PendingRequests() {
  const query = useQuery(adminRoleRequestsQuery('pending'))
  return (
    <Section id="na-cekanju" title="Zahtevi na čekanju" link={{ to: paths.adminRoleRequests, label: 'Svi zahtevi' }}>
      {query.isPending ? (
        <SmallLoading label="Učitavamo zahteve…" />
      ) : query.isError ? (
        <PartNote error={query.error} what="Lista zahteva" onRetry={() => void query.refetch()} />
      ) : query.data.items.length === 0 ? (
        <p className="py-4 text-small text-ink-muted">Nijedan zahtev ne čeka odluku.</p>
      ) : (
        <ul className="divide-y divide-line">
          {query.data.items.slice(0, 5).map(({ id, user, created_at }) => (
            <li key={id} className="flex items-center gap-3 py-2.5">
              <Avatar user={user} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-ink">
                  {user.first_name} {user.last_name}
                </p>
                <p className="truncate text-caption text-ink-muted">{user.email}</p>
              </div>
              <time dateTime={created_at} className="tnum shrink-0 text-caption text-ink-muted">
                {formatDate(created_at)}
              </time>
            </li>
          ))}
        </ul>
      )}
    </Section>
  )
}

function TopAuthors() {
  const query = useQuery(topAuthorsQuery(5))
  return (
    <Section id="najbolji-autori" title="Najbolje ocenjeni autori" link={{ to: paths.adminReports, label: 'PDF izveštaj' }}>
      {query.isPending ? (
        <SmallLoading label="Učitavamo autore…" />
      ) : query.isError ? (
        <PartNote error={query.error} what="Rang lista autora" onRetry={() => void query.refetch()} />
      ) : query.data.length === 0 ? (
        <p className="py-4 text-small text-ink-muted">Još nema ocenjenih autora.</p>
      ) : (
        <ol className="divide-y divide-line">
          {query.data.map(({ author, average_rating, trails_count }, i) => (
            <li key={author.id} className="grid grid-cols-[20px_minmax(0,1fr)_auto] items-center gap-3 py-2">
              <span className="tnum text-small text-ink-muted">{i + 1}.</span>
              <span className="min-w-0">
                <Link
                  to={paths.author(author.id)}
                  className="inline-flex min-h-11 max-w-full items-center font-semibold text-forest underline decoration-transparent underline-offset-4 hover:decoration-current"
                >
                  <span className="truncate">
                    {author.first_name} {author.last_name}
                  </span>
                </Link>
              </span>
              <span className="tnum text-small text-ink-muted">
                {average_rating !== null && <strong className="text-ink">{formatDecimal(average_rating)}, </strong>}
                {formatInt(trails_count)} {plural(trails_count, 'staza', 'staze', 'staza')}
              </span>
            </li>
          ))}
        </ol>
      )}
    </Section>
  )
}

export default function OverviewPage() {
  const stats = useQuery(statsQuery)
  return (
    <>
      <AdminHeading title="Pregled" />
      <section aria-label="Platforma u brojkama" className="mt-6">
        <QueryState
          query={stats}
          feature="Statistika platforme"
          errorTitle="Statistika nije učitana"
          loading={
            <LoadingRegion label="Učitavamo statistiku…" className={figureGrid}>
              {figures.map(({ key }) => (
                <div key={key} className={figureCell}>
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="mt-3 h-9 w-14" />
                </div>
              ))}
            </LoadingRegion>
          }
        >
          {(data) => (
            <dl className={figureGrid}>
              {figures.map(({ key, label, to }) => (
                <div key={key} className={`relative flex flex-col ${figureCell}`}>
                  <dt className="text-small font-semibold text-ink-muted">
                    {to ? (
                      // The whole figure opens the list it counts.
                      <Link to={to} className="underline decoration-transparent underline-offset-4 after:absolute after:inset-0 hover:text-forest hover:decoration-current">
                        {label}
                      </Link>
                    ) : (
                      label
                    )}
                  </dt>
                  <dd className="display tnum mt-1 text-h2-sm leading-none text-forest">{formatInt(data[key])}</dd>
                </div>
              ))}
            </dl>
          )}
        </QueryState>
      </section>

      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-10 xl:grid-cols-2 xl:gap-12">
        <PendingRequests />
        <TopAuthors />
      </div>

      <p className="mt-8 max-w-[70ch] text-small text-ink-muted">
        Broj svih prelazaka i najposećeniji planinski masiv računaju se samo za{' '}
        <Link to={paths.adminReports} className="font-semibold text-forest underline underline-offset-4 hover:decoration-2">
          PDF izveštaj
        </Link>
        .
      </p>
    </>
  )
}
