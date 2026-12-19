/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { Meter } from '@usebacklit/design-system'
import type { NumberField, NumberPlainOptions } from '@usebacklit/protocol'

import { BarTooltip } from './bar_tooltip.tsx'
import { Share } from './share.ts'

/** Show the percentage in a tooltip. The field tone colors the fill. */
export function PercentBarSummary({
  field,
  value,
}: {
  field: NumberField
  value: number
}): React.ReactNode {
  const { tone }: NumberPlainOptions = field
  const share = new Share(value, field.max)
  const percentage = share.percentage()

  if (percentage === undefined) {
    return (
      <Meter {...share.toMeter()} aria-label={field.label} tone={tone} className="w-32 shrink-0" />
    )
  }

  return (
    <BarTooltip share={share} label={field.label} tone={tone}>
      {percentage}
    </BarTooltip>
  )
}
