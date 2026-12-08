/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { NumberValue } from '@usebacklit/design-system'

/** A whole number. It shows no fraction digits, and ignores `decimals`: 3.7 shows as "4". */
export function IntegerValue({ value }: { value: unknown }): React.ReactNode {
  return (
    <NumberValue
      value={typeof value === 'number' ? value : null}
      format={{ maximumFractionDigits: 0 }}
    />
  )
}
