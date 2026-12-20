/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ZoneNode } from '@usebacklit/protocol'
import { useRefresh, useZone, ZoneScope } from '@usebacklit/ui-core'
import type React from 'react'

import { useViewState, useZoneState, ZoneStateContext } from '../view/view_state.ts'
import { Slot } from './slot.tsx'
import { ZoneRefreshAlert } from './zone_refresh_alert.tsx'

/**
 * Mark the zone with its ID and request state so the client can refresh it independently. With
 * `display: contents`, its children participate directly in the parent’s flex or
 * grid layout.
 */
export function Zone({ node }: { node: ZoneNode }): React.ReactElement {
  const zone = useZone(node)
  const refresh = useRefresh()
  const viewState = useViewState()
  const parentZoneState = useZoneState()
  const state =
    viewState === 'refreshing' || parentZoneState === 'refreshing' ? 'refreshing' : zone.state
  const hasZoneFailed = zone.state === 'error' && zone.error !== null

  return (
    <ZoneStateContext value={state}>
      <ZoneScope id={node.id}>
        <div
          data-slot="zone"
          data-zone-id={node.id}
          data-state={zone.state}
          aria-busy={zone.state === 'refreshing' || undefined}
          className="contents"
        >
          <Slot nodes={zone.content} />
          {hasZoneFailed && (
            <ZoneRefreshAlert
              onRetry={() => {
                void refresh({ zones: [node.id] })
              }}
            />
          )}
        </div>
      </ZoneScope>
    </ZoneStateContext>
  )
}
