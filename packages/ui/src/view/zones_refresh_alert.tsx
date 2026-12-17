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

/** Floating alert shown over server content when one or more zones fail to refresh. */
export function ZonesRefreshAlert({
  count,
  onRetry,
}: {
  count: number
  onRetry: () => void
}): React.ReactElement {
  return (
    <div
      data-slot="view-status"
      className="pointer-events-none sticky bottom-6 z-10 mt-auto flex justify-center px-4 pt-4"
    >
      <div className="pointer-events-auto">
        <FloatingStatus
          icon="warning"
          title={
            count === 1
              ? 'Part of this page did not refresh.'
              : `${count} parts of this page did not refresh.`
          }
          description="It shows the data from before."
          action={
            <button type="button" onClick={onRetry}>
              Try again
            </button>
          }
        />
      </div>
    </div>
  )
}
