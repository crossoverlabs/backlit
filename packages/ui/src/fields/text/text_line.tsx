/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { TextValue } from '@usebacklit/design-system'

/** Truncate long lines with an ellipsis while keeping the full text in the DOM. */
export function TextLine({ text }: { text: string }): React.ReactElement {
  return <TextValue lines="line">{text}</TextValue>
}
