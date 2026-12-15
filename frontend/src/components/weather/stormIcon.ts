import { CloudLightning, CloudRainWind, Wind } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { StormKind } from '../../types/api'

export const stormIcon: Record<StormKind, LucideIcon> = {
  thunderstorm: CloudLightning,
  strong_wind: Wind,
  heavy_precipitation: CloudRainWind,
}
