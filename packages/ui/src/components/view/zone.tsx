/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { FloatingStatus } from '@usebacklit/design-system'
import type { EmbedNode } from '@usebacklit/protocol'
import { useRefresh, useRequestState, useZone, ZoneScope } from '@usebacklit/ui-core'
import type React from 'react'

import { Slot } from './slot.tsx'

/** Alert shown by a zone when its own refresh fails. */
function ZoneRefreshAlert({
  message,
  onRetry,
}: {
  message: string | undefined
  onRetry: () => void
}): React.ReactElement {
  const description =
    message !== undefined && message !== '' ? message : 'It shows the data from before.'

  return (
    <div data-slot="zone-status">
      <FloatingStatus
        icon="warning"
        title="This section did not refresh."
        description={description}
        action={
          <button type="button" onClick={onRetry}>
            Try again
          </button>
        }
      />
    </div>
  )
}

/**
 * Mark the zone with its embed ID, zone name, and request state so the client
 * can refresh and scope URL state for it independently. With
 * `display: contents`, its children participate directly in the parent’s flex
 * or grid layout.
 */
export function Zone({ node }: { node: EmbedNode }): React.ReactElement {
  const zone = useZone(node)
  const refresh = useRefresh()
  const parentState = useRequestState()
  const zoneAddress = node.zone.address
  const zoneName = `${zoneAddress.resource}.${zoneAddress.zone}`
  const isSelfRefreshing = zone.state === 'refreshing' && parentState !== 'refreshing'
  const zoneError = zone.state === 'error' ? zone.error : null

  const handleRetry = () => {
    void refresh({ zoneId: zone.id })
  }

  return (
    <ZoneScope
      id={zone.id}
      address={zoneAddress}
      state={zone.state}
      requestEmbedStates={zone.requestEmbedStates}
    >
      <div
        data-slot="zone"
        data-zone-id={zone.id}
        data-zone={zoneName}
        data-state={zone.state}
        data-refreshing={isSelfRefreshing ? '' : undefined}
        aria-busy={zone.state === 'refreshing' || undefined}
        className="contents"
      >
        <Slot nodes={zone.content} />
        {zoneError !== null && (
          <ZoneRefreshAlert message={zoneError.message} onRetry={handleRetry} />
        )}
      </div>
    </ZoneScope>
  )
}
