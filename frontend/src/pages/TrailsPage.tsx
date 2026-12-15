// `/staze`: the trail register. The URL is the only state (filters, order, page), so a link, a
// reload and the browser's Back and Forward always show the same list.
import { useEffect, useMemo, useRef } from 'react'
import { useLocation, useSearchParams } from 'react-router'
import { ContourField } from '../components/ui/ContourField'
import { parseFilters, parsePage, toSearchParams } from '../features/trails/filters'
import type { TrailFilters } from '../features/trails/filters'
import { TrailRegister } from '../features/trails/TrailRegister'

export default function TrailsPage() {
  const [params, setParams] = useSearchParams()
  const { hash, key } = useLocation()
  const register = useRef<HTMLElement>(null)
  const filters = useMemo(() => parseFilters(params), [params])
  const page = parsePage(params)

  // "Pretraga" in the header and the tab bar links to /staze#pretraga: start in the search field.
  useEffect(() => {
    if (hash === '#pretraga') register.current?.querySelector<HTMLElement>('input[type=search]')?.focus()
  }, [hash, key])

  const change = (patch: Partial<TrailFilters>) => {
    // Refining the same search text keeps one history entry; every other change gets its own.
    const keys = Object.keys(patch)
    const refining = keys.length === 1 && keys[0] === 'search' && filters.search !== '' && patch.search !== ''
    setParams(toSearchParams({ ...filters, ...patch }), { replace: refining, preventScrollReset: true })
  }

  return (
    <>
      <title>Registar staza – Traily</title>
      <div className="relative isolate overflow-hidden">
        <ContourField seed={7} levels={18} className="absolute -top-24 -right-80 -z-10 h-[760px] w-[1240px] lg:-right-24 lg:w-[1680px]" />
        <div className="wrap pt-8 pb-10 md:pt-14 md:pb-14">
          <h1 className="display text-[54px] leading-[0.95] text-forest md:text-[84px]">Registar staza</h1>
          <p className="mt-5 max-w-[500px] text-lead text-ink-muted">
            Pronađite stazu po masivu, težini i dužini. Uspon, najviša tačka i vreme hoda svake staze stoje u istim
            kolonama, pa se lako porede.
          </p>
        </div>
      </div>
      <section
        ref={register}
        id="pretraga"
        aria-label="Pretraga staza"
        className="-mb-14 bg-stone pt-1 pb-14 md:mb-0 md:pb-20"
      >
        <div className="wrap">
          <TrailRegister
            mode="full"
            filters={filters}
            onChange={change}
            page={page}
            onPageChange={(next) => setParams(toSearchParams(filters, next), { preventScrollReset: true })}
          />
        </div>
      </section>
    </>
  )
}
