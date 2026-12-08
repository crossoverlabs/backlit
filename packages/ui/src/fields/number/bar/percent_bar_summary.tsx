/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { NumberField } from '@usebacklit/protocol'

import { BarTooltip } from './bar_tooltip.tsx'
import { Share } from './share.ts'

/** The bar of a percentage. Its tooltip shows the percentage alone: "42%". */
export function PercentBarSummary({
  field,
  value,
}: {
  field: NumberField
  value: number
}): React.ReactNode {
  const share = new Share(value, field.max)

  return (
    <BarTooltip share={share} label={field.label}>
      {share.percentage()}
    </BarTooltip>
  )
}
