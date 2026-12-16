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

/** Full-area offline error state shown when the first load gets no response. */
export function OfflineViewError({ onRetry }: { onRetry: () => void }): React.ReactElement {
  return (
    <ErrorState
      icon={<Icon name="offline" />}
      title="Cannot reach the server"
      description="Check your connection and try again."
      meta="No response"
      action={
        <button type="button" onClick={onRetry}>
          Try again
        </button>
      }
    />
  )
}
