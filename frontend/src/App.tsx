import { useState } from 'react'
import { SiteHeader } from './components/layout/SiteHeader'
import { SiteFooter } from './components/layout/SiteFooter'
import { MobileTabBar } from './components/layout/MobileTabBar'
import { currentUser, photoCredits, unreadNotifications } from './prototype/mockData'
import { HeroSection } from './prototype/sections/HeroSection'
import { PopularSection } from './prototype/sections/PopularSection'
import { SearchSection } from './prototype/sections/SearchSection'
import { emptyFilters } from './prototype/filters'
import type { Filters } from './prototype/filters'
import { FeaturedTrailSection } from './prototype/sections/FeaturedTrailSection'
import { TransitFormSection } from './prototype/sections/TransitFormSection'

/** Visual prototype of the "Outdoor Editorial" design system. No routing, auth or API calls yet. */
export default function App() {
  const [filters, setFilters] = useState<Filters>(emptyFilters)

  return (
    <>
      <a
        href="#glavni"
        className="fixed top-2 left-2 z-50 -translate-y-24 rounded-pill bg-forest px-5 py-3 font-semibold text-paper focus:translate-y-0"
      >
        Preskoči na sadržaj
      </a>
      <SiteHeader user={currentUser} unread={unreadNotifications} />
      <main id="glavni" tabIndex={-1} className="pb-14 focus:outline-none md:pb-0">
        <HeroSection
          filters={filters}
          onChange={setFilters}
          onSubmit={() => document.getElementById('pretraga')?.scrollIntoView({ behavior: 'smooth' })}
        />
        <PopularSection />
        <SearchSection filters={filters} onChange={setFilters} />
        <FeaturedTrailSection />
        <TransitFormSection />
      </main>
      <SiteFooter credits={photoCredits} />
      <MobileTabBar unread={unreadNotifications} />
    </>
  )
}
