/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Slot as SlotNodes } from '@usebacklit/protocol'
import type { RequestError } from '@usebacklit/ui-core'
import type React from 'react'

import { SlowViewLoad } from './slow_view_load.tsx'
import { ViewContent } from './view_content.tsx'
import { ViewError } from './view_error.tsx'

/**
 * Chooses what renders inside `BacklitView`: the full-area first-load error,
 * the centred first-load slow status, or the server content with its sibling
 * floating status overlay.
 */
export function ViewBody({
  firstLoadError,
  firstLoadSlow,
  content,
  viewFailed,
  failedZonesCount,
  viewSlow,
  zoneSlow,
  onRetryView,
  onRetryZones,
}: {
  firstLoadError: RequestError | null
  firstLoadSlow: boolean
  content: SlotNodes
  viewFailed: boolean
  failedZonesCount: number
  viewSlow: boolean
  zoneSlow: boolean
  onRetryView: () => void
  onRetryZones: () => void
}): React.ReactElement {
  if (firstLoadError !== null) {
    return <ViewError error={firstLoadError} onRetry={onRetryView} />
  }
  if (firstLoadSlow) {
    return <SlowViewLoad />
  }
  return (
    <ViewContent
      content={content}
      viewFailed={viewFailed}
      failedZonesCount={failedZonesCount}
      viewSlow={viewSlow}
      zoneSlow={zoneSlow}
      onRetryView={onRetryView}
      onRetryZones={onRetryZones}
    />
  )
}
