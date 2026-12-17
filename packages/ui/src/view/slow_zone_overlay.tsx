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

/** Floating spinner status shown over server content when a zone refresh is slow. */
export function SlowZoneOverlay(): React.ReactElement {
  return (
    <div
      data-slot="view-status"
      className="pointer-events-none sticky bottom-6 z-10 mt-auto flex justify-center px-4 pt-4"
    >
      <div className="pointer-events-auto">
        <FloatingStatus icon="spinner" title="Part of this page is taking longer than usual" />
      </div>
    </div>
  )
}
