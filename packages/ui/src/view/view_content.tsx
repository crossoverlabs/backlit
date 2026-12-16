/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Slot as SlotNodes } from '@usebacklit/protocol'
import type React from 'react'

import { Slot } from '../blocks/slot.tsx'
import { ViewOverlay } from './view_overlay.tsx'

/**
 * Renders the server content of a view alongside its sibling floating status
 * overlay so blocks keep their DOM nodes, state, and focus as alerts and slow
 * indicators appear and disappear.
 */
export function ViewContent({
  content,
  viewFailed,
  failedZonesCount,
  viewSlow,
  zoneSlow,
  onRetryView,
  onRetryZones,
}: {
  content: SlotNodes
  viewFailed: boolean
  failedZonesCount: number
  viewSlow: boolean
  zoneSlow: boolean
  onRetryView: () => void
  onRetryZones: () => void
}): React.ReactElement {
  return (
    <>
      <div data-slot="view-content">
        <Slot nodes={content} />
      </div>
      <ViewOverlay
        viewFailed={viewFailed}
        failedZonesCount={failedZonesCount}
        viewSlow={viewSlow}
        zoneSlow={zoneSlow}
        onRetryView={onRetryView}
        onRetryZones={onRetryZones}
      />
    </>
  )
}
