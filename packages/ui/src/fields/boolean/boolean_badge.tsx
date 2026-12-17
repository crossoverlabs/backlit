/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { Badge } from '@usebacklit/design-system'

/** Show "Yes" with the success tone or "No" with the neutral tone. */
export function BooleanBadge({ checked }: { checked: boolean }): React.ReactElement {
  return checked ? <Badge tone="success">Yes</Badge> : <Badge tone="neutral">No</Badge>
}
