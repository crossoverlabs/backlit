/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

import { SlowViewOverlay } from './slow_view_overlay.tsx'
import { SlowZoneOverlay } from './slow_zone_overlay.tsx'
import { ViewRefreshAlert } from './view_refresh_alert.tsx'
import { ZonesRefreshAlert } from './zones_refresh_alert.tsx'

/**
 * Chooses the floating status overlay anchored over server content. Refresh
 * alerts win over slow status indicators, and a view problem takes precedence
 * over zone problems.
 */
export function ViewOverlay({
  viewFailed,
  failedZonesCount,
  viewSlow,
  zoneSlow,
  onRetryView,
  onRetryZones,
}: {
  viewFailed: boolean
  failedZonesCount: number
  viewSlow: boolean
  zoneSlow: boolean
  onRetryView: () => void
  onRetryZones: () => void
}): React.ReactElement | null {
  if (viewFailed) {
    return <ViewRefreshAlert onRetry={onRetryView} />
  }
  if (failedZonesCount > 0) {
    return <ZonesRefreshAlert count={failedZonesCount} onRetry={onRetryZones} />
  }
  if (viewSlow) {
    return <SlowViewOverlay />
  }
  if (zoneSlow) {
    return <SlowZoneOverlay />
  }
  return null
}
