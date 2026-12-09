/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { NumberField, NumberPlainOptions } from '@usebacklit/protocol'

import { BarTooltip } from './bar_tooltip.tsx'
import { NumberBarCount } from './number_bar_count.tsx'
import { Share } from './share.ts'

/**
 * The bar of a count, with its fill in the tone of the field. Its tooltip shows the percentage and the count, such as
 * "42% · $4,200.00 / $10,000.00". With no percentage, such as with a `max` of
 * 0, it shows the count alone.
 */
export function CountBarSummary({
  field,
  value,
}: {
  field: NumberField
  value: number
}): React.ReactNode {
  const { tone }: NumberPlainOptions = field
  const share = new Share(value, field.max)
  const percentage = share.percentage()

  return (
    <BarTooltip share={share} label={field.label} tone={tone}>
      {percentage !== undefined && `${percentage} · `}
      <NumberBarCount field={field} value={value} />
    </BarTooltip>
  )
}
