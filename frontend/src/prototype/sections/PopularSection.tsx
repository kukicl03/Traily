import { memo } from 'react'
import { trails } from '../mockData'
import { TrailCard, TrailCardCompact } from '../../components/trail/TrailCard'
import { ButtonLink } from '../../components/ui/Button'
import { SectionHeading } from '../../components/ui/SectionHeading'

/** Memoized: it takes no props, so filter changes in App do not re-render it. */
export const PopularSection = memo(function PopularSection() {
  // GET /trails/popular?limit=3 (Redis cache). Ordered by rating, then favourites.
  const popular = trails
    .filter((t) => t.image_url)
    .toSorted((a, b) => (b.average_rating ?? 0) - (a.average_rating ?? 0) || b.favorites_count - a.favorites_count)
    .slice(0, 3)
  const [lead, ...rest] = popular

  return (
    <section id="popularne" aria-labelledby="popularne-naslov" className="border-t border-line pt-10 pb-14 md:pt-12 md:pb-20">
      <div className="wrap">
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:gap-10">
          <div>
            <SectionHeading id="popularne-naslov">Najbolje ocenjene staze</SectionHeading>
            <p className="mt-3 text-ink-muted">Poredak po prosečnoj oceni planinara, zatim po broju omiljenih.</p>
          </div>
          <ButtonLink href="#pretraga" variant="secondary" className="justify-self-start">
            Sve staze
          </ButtonLink>
        </div>

        <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-10 md:mt-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-14">
          <TrailCard trail={lead} rank={1} />
          <div>
            <ol start={2} className="flex flex-col divide-y divide-line lg:border-l lg:border-line lg:pl-10">
              {rest.map((t, i) => (
                <li key={t.id} className="py-6 first:pt-0 last:pb-0">
                  <TrailCardCompact trail={t} rank={i + 2} />
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  )
})
