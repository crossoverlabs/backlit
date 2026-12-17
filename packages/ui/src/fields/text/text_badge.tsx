/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { Tone } from '@usebacklit/protocol'
import { Badge } from '@usebacklit/design-system'

/**
 * A text in a badge of its tone. A badge never wraps. With no tone, the badge
 * draws as `neutral`.
 */
export function TextBadge({
  text,
  tone,
}: {
  text: string
  tone?: Tone | undefined
}): React.ReactElement {
  return <Badge tone={tone}>{text}</Badge>
}
