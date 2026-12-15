import { CloudLightning, CloudRainWind, Wind } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { stormKindLabel } from '../../i18n/labels'
import type { StormKind } from '../../types/api'

const icons: Record<StormKind, LucideIcon> = {
  thunderstorm: CloudLightning,
  strong_wind: Wind,
  heavy_precipitation: CloudRainWind,
}

/**
 * Severe weather note: icon, kind in words, one line of detail. Used on the forecast now; the same
 * look serves `storm_warning` notifications (phase 7), which carry the same `StormKind`.
 */
export function WeatherWarning({ kind, children }: { kind: StormKind; children: ReactNode }) {
  const Icon = icons[kind]
  return (
    <div className="flex items-start gap-2 rounded-tag bg-warning-bg px-3 py-2.5 text-caption text-warning">
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
      <p>
        <span className="font-bold">{stormKindLabel[kind]}.</span> {children}
      </p>
    </div>
  )
}
