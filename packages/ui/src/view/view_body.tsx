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

import { ViewError } from './view_error.tsx'

/**
 * Chooses what renders inside `BacklitView`: the full-area first-load error
 * or the server content with its sibling refresh alert.
 */
export function ViewBody({
  firstLoadError,
  onRetryView,
  children,
}: {
  firstLoadError: RequestError | null
  onRetryView: () => void
  children: React.ReactElement
}): React.ReactElement {
  if (firstLoadError !== null) {
    return <ViewError error={firstLoadError} onRetry={onRetryView} />
  }
  return children
}
