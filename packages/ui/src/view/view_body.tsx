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
  isFirstLoadSlow,
  content,
  hasViewFailed,
  failedZoneCount,
  isViewSlow,
  hasSlowZone,
  onRetryView,
  onRetryZones,
}: {
  firstLoadError: RequestError | null
  isFirstLoadSlow: boolean
  content: SlotNodes
  hasViewFailed: boolean
  failedZoneCount: number
  isViewSlow: boolean
  hasSlowZone: boolean
  onRetryView: () => void
  onRetryZones: () => void
}): React.ReactElement {
  if (firstLoadError !== null) {
    return <ViewError error={firstLoadError} onRetry={onRetryView} />
  }
  if (isFirstLoadSlow) {
    return <SlowViewLoad />
  }
  return (
    <ViewContent
      content={content}
      hasViewFailed={hasViewFailed}
      failedZoneCount={failedZoneCount}
      isViewSlow={isViewSlow}
      hasSlowZone={hasSlowZone}
      onRetryView={onRetryView}
      onRetryZones={onRetryZones}
    />
  )
}
