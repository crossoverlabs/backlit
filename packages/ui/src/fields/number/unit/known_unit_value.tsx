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

import { FractionDigits } from '../fraction_digits.ts'
import type { MeasurementUnit } from './measurement_unit.ts'
import type { NumberFormatValueProps } from '../number_display_component.ts'

/**
 * Show the short unit label in the same color as the number, for example
 * "2.4 kg" or "88 km/h".
 */
export function KnownUnitValue({
  field,
  value,
  unit,
  numberDisplay: NumberDisplay,
  prefix,
  suffix,
}: Omit<NumberFormatValueProps<Extract<NumberField, { format: 'unit' }>>, 'value'> & {
  value: number
  unit: MeasurementUnit
}): React.ReactNode {
  return (
    <NumberDisplay
      value={value}
      format={{ ...unit.toFormat(), ...new FractionDigits(field.decimals).toFormat() }}
      tone={field.tone}
      prefix={prefix}
      suffix={suffix}
    />
  )
}
