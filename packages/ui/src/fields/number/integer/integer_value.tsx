/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

import type { NumberText } from '../number_text.ts'

/** A whole number. It shows no fraction digits, and ignores `decimals`: 3.7 shows as "4". */
export function IntegerValue({
  value,
  text: Text,
}: {
  value: unknown
  text: NumberText
}): React.ReactNode {
  return (
    <Text value={typeof value === 'number' ? value : null} format={{ maximumFractionDigits: 0 }} />
  )
}
