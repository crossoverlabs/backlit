/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ZoneNode } from '@usebacklit/protocol'
import { useZone } from '@usebacklit/ui-core'
import type React from 'react'

import { useViewState, useZoneState, ZoneStateContext } from '../view/view_state.ts'
import { Slot } from './slot.tsx'

/**
 * Renders a zone around its own slot, marked with the ID and request state of
 * the zone. The zone makes no box of its own (`display: contents`), so its
 * blocks lay out in the flex or the grid of the parent as the other blocks do.
 * A zone is a unit of refresh, not a visual.
 */
export function Zone({ node }: { node: ZoneNode }): React.ReactElement {
  const zone = useZone(node)
  const viewState = useViewState()
  const parentZoneState = useZoneState()
  const state =
    viewState === 'refreshing' || parentZoneState === 'refreshing' ? 'refreshing' : zone.state

  return (
    <ZoneStateContext value={state}>
      <div
        data-slot="zone"
        data-zone-id={node.id}
        data-state={zone.state}
        aria-busy={zone.state === 'refreshing' || undefined}
        className="contents"
      >
        <Slot nodes={zone.content} />
      </div>
    </ZoneStateContext>
  )
}
