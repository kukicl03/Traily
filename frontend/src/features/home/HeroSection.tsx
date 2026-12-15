import { useId, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router'
import { ChevronDown, Search } from 'lucide-react'
import { paths } from '../../app/paths'
import { heroPhoto } from '../../content/photos'
import { difficultyLabel } from '../../i18n/labels'
import { formatInt, plural } from '../../lib/format'
import type { Difficulty } from '../../types/api'
import { DifficultyShape } from '../../components/trail/Difficulty'
import { ContourField } from '../../components/ui/ContourField'
import { ChoiceChip } from '../../components/ui/Chip'
import { emptyFilters, trailsUrl } from '../trails/filters'
import type { TrailFilters } from '../trails/filters'
import { mountainRangesQuery, trailListQuery } from '../trails/queries'

/**
 * Card on the photograph. The peak and its height are facts about the picture; the number of
 * trails comes from the Engine and is left out when it is not known.
 */
function PicturedPeak() {
  const { peak, rangeName, heightM } = heroPhoto.pictured
  const ranges = useQuery(mountainRangesQuery)
  const range = ranges.data?.find((r) => r.name === rangeName)
  const trails = useQuery({
    ...trailListQuery({ mountain_range_id: range?.id, per_page: 1 }),
    enabled: range !== undefined,
  })
  const count = trails.data?.total
  return (
    <Link
      to={range ? trailsUrl(paths.trails, { mountain_range_id: String(range.id) }) : paths.trails}
      className="group relative -mt-12 ml-4 block w-[min(300px,calc(100%-32px))] bg-forest p-5 text-paper transition-colors hover:bg-forest-deep lg:absolute lg:bottom-10 lg:-left-8 lg:m-0 xl:-left-16"
    >
      <span className="block text-caption font-bold text-lime">Na fotografiji</span>
      <span className="display mt-1 block text-[26px] leading-tight text-paper underline decoration-transparent decoration-1 underline-offset-4 group-hover:decoration-lime">
        {peak}, {rangeName}
      </span>
      <span className="tnum mt-4 grid grid-cols-[auto_1fr] gap-8 border-t border-paper/20 pt-3 text-caption text-paper/75">
        <span>
          <span className="block text-body font-bold text-paper">{formatInt(heightM)} m</span>
          vrh
        </span>
        {count !== undefined && (
          <span>
            <span className="block text-body font-bold text-paper">{formatInt(count)}</span>
            {plural(count, 'staza', 'staze', 'staza')} u registru
          </span>
        )}
      </span>
    </Link>
  )
}

export function HeroSection() {
  const navigate = useNavigate()
  const ranges = useQuery(mountainRangesQuery)
  const [filters, setFilters] = useState<TrailFilters>(emptyFilters)
  const qId = useId()
  const rId = useId()
  const set = <K extends keyof TrailFilters>(key: K, value: TrailFilters[K]) =>
    setFilters((f) => ({ ...f, [key]: value }))

  return (
    <section id="vrh" aria-labelledby="hero-naslov" className="relative isolate overflow-hidden">
      <ContourField seed={7} levels={18} className="absolute -bottom-40 -left-48 -z-10 h-[620px] w-[1100px]" />

      <div className="wrap pt-8 pb-12 md:pt-14 lg:min-h-[540px] lg:pt-14 lg:pb-14">
        <div className="hero-enter lg:max-w-[54%]">
          <h1
            id="hero-naslov"
            className="display text-[54px] leading-[0.95] text-forest md:text-[84px] lg:text-[clamp(78px,7.1vw,106px)]"
          >
            Svet je lepši iz visine.
          </h1>
          <p className="mt-6 max-w-[500px] text-lead text-ink-muted">
            Staze srpskih planina koje opisuju sami planinari: deonice, uspon, najviša tačka i prognoza za vrh pre
            nego što krenete.
          </p>
        </div>

        <form
          role="search"
          aria-label="Pretraga staza"
          className="hero-enter-late mt-9 lg:max-w-[54%]"
          onSubmit={(e) => {
            e.preventDefault()
            void navigate(trailsUrl(paths.trails, filters))
          }}
        >
          <div className="grid rounded-[24px] border border-forest/25 bg-white md:grid-cols-[minmax(0,1fr)_minmax(0,200px)_auto] md:rounded-pill md:p-1.5">
            <div className="relative border-b border-line px-5 pt-2.5 focus-within:rounded-t-[23px] focus-within:ring-2 focus-within:ring-forest focus-within:ring-inset md:focus-within:rounded-pill pb-1 md:border-b-0 md:py-1 md:pl-6">
              <label htmlFor={qId} className="block text-label font-bold text-forest">
                Staza ili vrh
              </label>
              <input
                id={qId}
                type="search"
                name="search"
                autoComplete="off"
                value={filters.search}
                onChange={(e) => set('search', e.target.value)}
                placeholder="Midžor, Rtanj, Trem…"
                className="h-10 w-full bg-transparent text-body text-ink placeholder:text-ink-muted focus:outline-none"
              />
            </div>
            <div className="relative px-5 pt-2.5 pb-1 focus-within:ring-2 focus-within:ring-forest focus-within:ring-inset md:rounded-pill md:border-l md:border-line md:py-1">
              <label htmlFor={rId} className="block text-label font-bold text-forest">
                Planinski masiv
              </label>
              <select
                id={rId}
                name="mountain_range_id"
                value={filters.mountain_range_id}
                onChange={(e) => set('mountain_range_id', e.target.value)}
                className="h-10 w-full appearance-none bg-transparent pr-7 text-body text-ink focus:outline-none"
              >
                <option value="">Svi masivi</option>
                {ranges.data?.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
              <ChevronDown aria-hidden className="pointer-events-none absolute right-5 bottom-4 size-4 text-ink-muted md:bottom-3.5" />
            </div>
            <div className="p-2 md:p-0">
              <button
                type="submit"
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-pill bg-forest px-6 font-semibold text-paper transition-[background-color,transform] hover:bg-forest-deep active:translate-y-px md:h-full md:min-h-14"
              >
                <Search aria-hidden className="size-[18px]" />
                Pretraži staze
              </button>
            </div>
          </div>

          <fieldset className="mt-4 flex flex-wrap items-center gap-x-1.5 gap-y-2 md:gap-x-2">
            <legend className="sr-only float-left mr-2 text-caption font-bold text-ink-muted md:not-sr-only">Težina</legend>
            {([['', 'Sve'], ...(['easy', 'medium', 'hard'] as const).map((d) => [d, difficultyLabel[d]])] as [
              '' | Difficulty,
              string,
            ][]).map(([value, label]) => (
              <ChoiceChip
                key={value || 'sve'}
                name="hero-tezina"
                value={value}
                checked={filters.difficulty === value}
                onSelect={() => set('difficulty', value)}
                density="compact"
              >
                {value && <DifficultyShape value={value} />}
                {label}
              </ChoiceChip>
            ))}
          </fieldset>
        </form>
      </div>

      <figure className="hero-enter relative mx-4 mb-4 md:mx-6 lg:absolute lg:top-0 lg:right-0 lg:bottom-8 lg:m-0 lg:w-[41vw] xl:max-w-[640px]">
        <img
          src={heroPhoto.src}
          alt={heroPhoto.alt}
          width={1920}
          height={1280}
          fetchPriority="high"
          className="aspect-[4/3] w-full object-cover object-[70%_50%] md:aspect-[16/9] lg:aspect-auto lg:size-full"
        />
        <PicturedPeak />
      </figure>
    </section>
  )
}
