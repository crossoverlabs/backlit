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
import { Meter, MeterText } from '@usebacklit/design-system'

import { Share } from './share.ts'

/**
 * The bar of a percentage, and the percentage alone: "42%". The fill of the
 * bar takes the tone of the field, and the percentage keeps its own colour.
 */
export function PercentBarDetail({
  field,
  value,
}: {
  field: NumberField
  value: number
}): React.ReactNode {
  const { tone }: NumberPlainOptions = field
  const share = new Share(value, field.max)

  return (
    <span className="inline-flex items-center gap-3">
      <Meter {...share.toMeter()} aria-label={field.label} tone={tone} className="w-40 shrink-0" />
      <MeterText percentage={share.percentage()} />
    </span>
  )
}
