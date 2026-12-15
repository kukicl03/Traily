// TEMPORARY: the approved home page composition on mock data (moved from App.tsx unchanged).
// Deleted in phase 3, when the sections move to `features/` and use the API.
import { useState } from 'react'
import { HeroSection } from './sections/HeroSection'
import { PopularSection } from './sections/PopularSection'
import { SearchSection } from './sections/SearchSection'
import { FeaturedTrailSection } from './sections/FeaturedTrailSection'
import { TransitFormSection } from './sections/TransitFormSection'
import { emptyFilters } from './filters'
import type { Filters } from './filters'

export function PrototypeHome() {
  const [filters, setFilters] = useState<Filters>(emptyFilters)

  return (
    <>
      <HeroSection
        filters={filters}
        onChange={setFilters}
        onSubmit={() => document.getElementById('pretraga')?.scrollIntoView({ behavior: 'smooth' })}
      />
      <PopularSection />
      <SearchSection filters={filters} onChange={setFilters} />
      <FeaturedTrailSection />
      <TransitFormSection />
    </>
  )
}
