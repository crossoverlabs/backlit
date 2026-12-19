/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { RequestError } from '@usebacklit/ui-core'
import type React from 'react'

import { SlowViewLoad } from './slow_view_load.tsx'
import { ViewError } from './view_error.tsx'

/**
 * Chooses what renders inside `BacklitView`: the full-area first-load error,
 * the centred first-load slow status, or the server content with its sibling
 * floating status overlay.
 */
export function ViewBody({
  firstLoadError,
  isFirstLoadSlow,
  onRetryView,
  children,
}: {
  firstLoadError: RequestError | null
  isFirstLoadSlow: boolean
  onRetryView: () => void
  children: React.ReactElement
}): React.ReactElement {
  if (firstLoadError !== null) {
    return <ViewError error={firstLoadError} onRetry={onRetryView} />
  }
  if (isFirstLoadSlow) {
    return <SlowViewLoad />
  }
  return children
}
