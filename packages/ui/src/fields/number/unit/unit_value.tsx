/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { useEffect } from 'react'
import type { NumberField } from '@usebacklit/protocol'

import { useBacklit } from '../../../context.ts'
import { FractionDigits } from '../fraction_digits.ts'
import { MeasurementUnit } from './measurement_unit.ts'
import type { NumberText } from '../number_text.ts'
import type { FieldValueProps } from '../../../types.ts'

/**
 * A measurement. It shows the short form of its unit, in the same colour as
 * the digits: 2.4 `kilogram` shows as "2.4 kg", and 88 `kilometer-per-hour`
 * as "88 km/h". A measurement with no unit, or with a name that
 * `Intl.NumberFormat` does not know, draws as "—", and reports a defect once.
 */
export function UnitValue({
  field,
  value,
  text: Text,
  prefix,
  suffix,
}: FieldValueProps<Extract<NumberField, { format: 'unit' }>> & {
  text: NumberText
  prefix?: string | undefined
  suffix?: string | undefined
}): React.ReactNode {
  const { onDefect } = useBacklit()
  const unit = MeasurementUnit.fromField(field)
  const amount = typeof value === 'number' ? value : null
  const isMissingUnit = amount !== null && unit === undefined

  useEffect(() => {
    if (isMissingUnit) {
      onDefect({
        message: `a measurement in field "${field.name}" has no unit of Intl.NumberFormat; showing "—".`,
      })
    }
  }, [isMissingUnit, field.name, onDefect])

  if (amount === null || unit === undefined) {
    return <Text value={null} />
  }

  return (
    <Text
      value={amount}
      format={{ ...unit.toFormat(), ...new FractionDigits(field.decimals).toFormat() }}
      tone={field.tone}
      prefix={prefix}
      suffix={suffix}
    />
  )
}
