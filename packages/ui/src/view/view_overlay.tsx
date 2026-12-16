/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { FloatingStatus } from '@usebacklit/design-system'
import type React from 'react'

/**
 * Floating status overlay anchored at the bottom centre of the content panel
 * over server content. Refresh alerts always win over slow status indicators,
 * and a view problem takes precedence over zone problems.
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
  let status: React.ReactElement | null = null

  if (viewFailed) {
    status = (
      <FloatingStatus
        icon="warning"
        title="This page did not refresh."
        description="It shows the data from before."
        action={
          <button type="button" onClick={onRetryView}>
            Try again
          </button>
        }
      />
    )
  } else if (failedZonesCount > 0) {
    status = (
      <FloatingStatus
        icon="warning"
        title={
          failedZonesCount === 1
            ? 'Part of this page did not refresh.'
            : `${failedZonesCount} parts of this page did not refresh.`
        }
        description="It shows the data from before."
        action={
          <button type="button" onClick={onRetryZones}>
            Try again
          </button>
        }
      />
    )
  } else if (viewSlow) {
    status = <FloatingStatus icon="spinner" title="This page is taking longer than usual" />
  } else if (zoneSlow) {
    status = <FloatingStatus icon="spinner" title="Part of this page is taking longer than usual" />
  }

  if (status === null) {
    return null
  }

  return (
    <div
      data-slot="view-status"
      className="pointer-events-none sticky bottom-6 z-10 mt-auto flex justify-center px-4 pt-4"
    >
      <div className="pointer-events-auto">{status}</div>
    </div>
  )
}
