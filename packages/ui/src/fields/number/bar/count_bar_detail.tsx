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

import { NumberBarCount } from './number_bar_count.tsx'
import { Share } from './share.ts'

/**
 * Show the percentage and a muted count beside the bar, as in "42% $4,200 /
 * $10,000". Only the fill uses the field tone. Omit the percentage if the
 * maximum is missing or nonpositive.
 */
export function CountBarDetail({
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
      <MeterText
        percentage={share.percentage()}
        count={<NumberBarCount field={field} value={value} />}
      />
    </span>
  )
}
