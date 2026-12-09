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
import { Affixes } from '../affixes.ts'
import { FractionDigits } from '../fraction_digits.ts'
import { NumberControl } from '../number_control.tsx'
import { PlainNumberInput } from '../plain/plain_number_input.tsx'
import { SameUnitScale } from '../same_unit_scale.ts'
import { MeasurementUnit } from './measurement_unit.ts'
import type { FieldInputProps } from '../../../types.ts'

/**
 * Edits a measurement. It shows the short label of its unit as a fixed
 * marker, on the side where the locale puts it: "kg" after the value in
 * en-US, and "km" before the value and "/saa" after it for
 * `kilometer-per-hour` in Swahili. The form holds the number. A measurement
 * with no unit of `Intl.NumberFormat` edits as a plain number, and reports a
 * defect once. The free text of the field joins the label on its own side:
 * "kg / day".
 */
export function UnitInput(
  props: FieldInputProps<Extract<NumberField, { role: 'input'; format: 'unit' }>>
): React.ReactElement {
  const { onDefect } = useBacklit()
  const { field } = props
  const unit = MeasurementUnit.fromField(field)
  const isMissingUnit = unit === undefined

  useEffect(() => {
    if (isMissingUnit) {
      onDefect({
        message: `a measurement in field "${field.name}" has no unit of Intl.NumberFormat; editing it as a plain number.`,
      })
    }
  }, [isMissingUnit, field.name, onDefect])

  if (unit === undefined) {
    return <PlainNumberInput {...props} />
  }

  return (
    <NumberControl
      {...props}
      format={new FractionDigits(field.decimals).toFormat() ?? {}}
      scale={new SameUnitScale()}
      {...Affixes.fromField(field).around(unit.marker())}
    />
  )
}
