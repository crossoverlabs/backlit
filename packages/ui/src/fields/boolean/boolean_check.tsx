/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { CheckMark } from '@usebacklit/design-system'

/** A boolean as a check mark for `true`, and a dash for `false`. */
export function BooleanCheck({ checked }: { checked: boolean }): React.ReactElement {
  return <CheckMark checked={checked} />
}
