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
import type { NumberFormatValueProps } from '../number_text.ts'

/**
 * A measurement with a unit of `Intl.NumberFormat`. It shows the short form
 * of its unit, in the same colour as the digits: 2.4 `kilogram` shows as
 * "2.4 kg", and 88 `kilometer-per-hour` as "88 km/h".
 */
export function KnownUnitValue({
  field,
  value,
  unit,
  text: Text,
  prefix,
  suffix,
}: Omit<NumberFormatValueProps<Extract<NumberField, { format: 'unit' }>>, 'value'> & {
  value: number
  unit: MeasurementUnit
}): React.ReactNode {
  return (
    <Text
      value={value}
      format={{ ...unit.toFormat(), ...new FractionDigits(field.decimals).toFormat() }}
      tone={field.tone}
      prefix={prefix}
      suffix={suffix}
    />
  )
}
