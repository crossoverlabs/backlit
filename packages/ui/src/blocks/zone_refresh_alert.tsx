/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { FloatingStatus } from '@usebacklit/design-system'
import type React from 'react'

/** Alert shown by a zone when its own refresh fails. */
export function ZoneRefreshAlert({ onRetry }: { onRetry: () => void }): React.ReactElement {
  return (
    <div data-slot="zone-status">
      <FloatingStatus
        icon="warning"
        title="This section did not refresh."
        description="It shows the data from before."
        action={
          <button type="button" onClick={onRetry}>
            Try again
          </button>
        }
      />
    </div>
  )
}
