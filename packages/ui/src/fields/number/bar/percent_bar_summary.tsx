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
import { Share } from './share.ts'

/**
 * The bar of a percentage, with its fill in the tone of the field. Its
 * tooltip shows the percentage alone: "42%".
 */
export function PercentBarSummary({
  field,
  value,
}: {
  field: NumberField
  value: number
}): React.ReactNode {
  const { tone }: NumberPlainOptions = field
  const share = new Share(value, field.max)

  return (
    <BarTooltip share={share} label={field.label} tone={tone}>
      {share.percentage()}
    </BarTooltip>
  )
}
