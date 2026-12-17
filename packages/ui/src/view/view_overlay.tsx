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
 * Show refresh failures before slow requests. For each, check the view
 * before its zones.
 */
export function ViewOverlay({
  hasViewFailed,
  failedZoneCount,
  isViewSlow,
  hasSlowZone,
  onRetryView,
  onRetryZones,
}: {
  hasViewFailed: boolean
  failedZoneCount: number
  isViewSlow: boolean
  hasSlowZone: boolean
  onRetryView: () => void
  onRetryZones: () => void
}): React.ReactElement | null {
  if (hasViewFailed) {
    return <ViewRefreshAlert onRetry={onRetryView} />
  }
  if (failedZoneCount > 0) {
    return <ZonesRefreshAlert count={failedZoneCount} onRetry={onRetryZones} />
  }
  if (isViewSlow) {
    return <SlowViewOverlay />
  }
  if (hasSlowZone) {
    return <SlowZoneOverlay />
  }
  return null
}
