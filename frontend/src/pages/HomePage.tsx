// `/`: the approved home page. Each section loads its own data, so one failed request never
// takes the others down.
import { FeaturedTrailSection } from '../features/home/FeaturedTrailSection'
import { HeroSection } from '../features/home/HeroSection'
import { PopularSection } from '../features/home/PopularSection'
import { RegisterSection } from '../features/home/RegisterSection'
import { TransitSection } from '../features/home/TransitSection'
import { useHashTarget } from '../lib/useHashTarget'

export default function HomePage() {
  useHashTarget()
  return (
    <>
      <HeroSection />
      <PopularSection />
      <RegisterSection />
      <FeaturedTrailSection />
      <TransitSection />
    </>
  )
}
