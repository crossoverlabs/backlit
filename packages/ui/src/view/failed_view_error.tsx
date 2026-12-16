/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { ErrorState, Icon } from '@usebacklit/design-system'
import type React from 'react'

/** Full-area error state shown when the first load returns an unexpected HTTP status. */
export function FailedViewError({
  status,
  message,
  onRetry,
}: {
  status: number
  message: string | undefined
  onRetry: () => void
}): React.ReactElement {
  return (
    <ErrorState
      icon={<Icon name="warning" />}
      title="This page did not load"
      description={
        message !== undefined && message !== ''
          ? message
          : 'The server returned an unexpected error.'
      }
      meta={String(status)}
      action={
        <button type="button" onClick={onRetry}>
          Try again
        </button>
      }
    />
  )
}
