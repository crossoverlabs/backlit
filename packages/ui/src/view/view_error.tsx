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

import { FailedViewError } from './failed_view_error.tsx'
import { NotFoundViewError } from './not_found_view_error.tsx'
import { OfflineViewError } from './offline_view_error.tsx'

/** Chooses the full-area error component for a view whose first load failed. */
export function ViewError({
  error,
  onRetry,
}: {
  error: RequestError
  onRetry: () => void
}): React.ReactElement {
  if (error.status === 404) {
    return <NotFoundViewError message={error.message} />
  }
  if (error.status === 0) {
    return <OfflineViewError onRetry={onRetry} />
  }
  return <FailedViewError status={error.status} message={error.message} onRetry={onRetry} />
}
