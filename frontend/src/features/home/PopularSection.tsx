import { useQuery } from '@tanstack/react-query'
import { paths } from '../../app/paths'
import { EmptyState } from '../../components/feedback/EmptyState'
import { QueryState } from '../../components/feedback/QueryState'
import { LoadingRegion, Skeleton } from '../../components/feedback/Skeleton'
import { TrailCard, TrailCardCompact } from '../../components/trail/TrailCard'
import { ButtonLinkTo } from '../../components/ui/Button'
import { SectionHeading } from '../../components/ui/SectionHeading'
import { popularTrailsQuery } from '../trails/queries'

export const POPULAR_LIMIT = 3

const columns =
  'mt-8 grid grid-cols-[minmax(0,1fr)] gap-10 md:mt-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-14'

function PopularSkeleton() {
  return (
    <LoadingRegion label="Učitavamo staze…" className={columns}>
      <div className="flex flex-col gap-4">
        <Skeleton className="aspect-[3/2] w-full" />
        <Skeleton className="h-9 w-4/5" />
        <Skeleton className="h-12 w-full" />
      </div>
      <div className="flex flex-col gap-10 lg:pl-10">
        {[0, 1].map((i) => (
          <div key={i} className="grid grid-cols-[120px_minmax(0,1fr)] gap-4 md:grid-cols-[180px_minmax(0,1fr)] md:gap-6">
            <Skeleton className="aspect-[4/5] w-full" />
            <div className="flex flex-col gap-3">
              <Skeleton className="h-3 w-1/2" />
              <Skeleton className="h-6 w-full" />
            </div>
          </div>
        ))}
      </div>
    </LoadingRegion>
  )
}

export function PopularSection() {
  const query = useQuery(popularTrailsQuery(POPULAR_LIMIT))
  const ranked = query.data?.source === 'popular'

  return (
    <section
      id="popularne"
      aria-labelledby="popularne-naslov"
      className="border-t border-line pt-10 pb-14 md:pt-12 md:pb-20"
    >
      <div className="wrap">
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:gap-10">
          <div>
            <SectionHeading id="popularne-naslov">{ranked ? 'Popularne staze' : 'Najbolje ocenjene staze'}</SectionHeading>
            <p className="mt-3 text-ink-muted">
              {ranked
                ? 'Staze koje planinari najviše cene i čuvaju.'
                : 'Poredak po prosečnoj oceni planinara, zatim po broju ocena.'}
            </p>
          </div>
          <ButtonLinkTo to={paths.trails} variant="secondary" className="justify-self-start">
            Sve staze
          </ButtonLinkTo>
        </div>

        <QueryState
          query={query}
          headingLevel={3}
          errorTitle="Staze nisu učitane"
          loading={<PopularSkeleton />}
          isEmpty={(d) => d.items.length === 0}
          empty={
            <div className="mt-8">
              <EmptyState title="Još nema ocenjenih staza" headingLevel={3}>
                Kada planinari ocene prve staze, najbolje će se pojaviti ovde.
              </EmptyState>
            </div>
          }
        >
          {({ items: [lead, ...rest] }) => (
            <div className={columns}>
              <TrailCard trail={lead} rank={1} />
              {rest.length > 0 && (
                <ol start={2} className="flex flex-col divide-y divide-line lg:border-l lg:border-line lg:pl-10">
                  {rest.map((t, i) => (
                    <li key={t.id} className="py-6 first:pt-0 last:pb-0">
                      <TrailCardCompact trail={t} rank={i + 2} />
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )}
        </QueryState>
      </div>
    </section>
  )
}
