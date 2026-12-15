import { useState } from 'react'
import { SectionHeading } from '../../components/ui/SectionHeading'
import { emptyFilters } from '../trails/filters'
import type { TrailFilters } from '../trails/filters'
import { TrailRegister } from '../trails/TrailRegister'

/** The register on the home page: the same filters, the first rows, and a link to /staze. */
export function RegisterSection() {
  const [filters, setFilters] = useState<TrailFilters>(emptyFilters)

  return (
    <section id="pretraga" aria-labelledby="pretraga-naslov" className="bg-stone py-14 md:py-20">
      <div className="wrap">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:gap-10">
          <SectionHeading id="pretraga-naslov">Registar staza</SectionHeading>
          <p className="max-w-[380px] text-ink-muted md:text-right">
            Suzite izbor po masivu, težini i tipu. Brojke u kolonama se porede jedna ispod druge.
          </p>
        </div>
        <TrailRegister
          mode="preview"
          filters={filters}
          onChange={(patch) => setFilters((f) => ({ ...f, ...patch }))}
        />
      </div>
    </section>
  )
}
