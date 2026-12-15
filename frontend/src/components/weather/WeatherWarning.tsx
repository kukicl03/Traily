import type { ReactNode } from 'react'
import { stormKindLabel } from '../../i18n/labels'
import type { StormKind } from '../../types/api'
import { stormIcon } from './stormIcon'

/**
 * Severe weather note: icon, kind in words, one line of detail. Used on
 * the forecast; `storm_warning` notifications share its icons and ground.
 */
export function WeatherWarning({ kind, children }: { kind: StormKind; children: ReactNode }) {
  const Icon = stormIcon[kind]
  return (
    <div className="flex items-start gap-2 rounded-tag bg-warning-bg px-3 py-2.5 text-caption text-warning">
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
      <p>
        <span className="font-bold">{stormKindLabel[kind]}.</span> {children}
      </p>
    </div>
  )
}
