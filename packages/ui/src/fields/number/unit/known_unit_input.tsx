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

import { Affixes } from '../affixes.ts'
import { FractionDigits } from '../fraction_digits.ts'
import { NumberControl } from '../number_control.tsx'
import { SameUnitScale } from '../same_unit_scale.ts'
import type { MeasurementUnit } from './measurement_unit.ts'
import type { FieldInputProps } from '../../../types.ts'

/**
 * Edits a measurement with a unit of `Intl.NumberFormat`. It shows the short
 * label of its unit as a fixed marker, on the side where the locale puts it:
 * "kg" after the value in en-US, and "km" before the value and "/saa" after
 * it for `kilometer-per-hour` in Swahili. The form holds the number. The
 * free text of the field joins the label on its own side: "kg / day".
 */
export function KnownUnitInput({
  unit,
  ...props
}: FieldInputProps<Extract<NumberField, { role: 'input'; format: 'unit' }>> & {
  unit: MeasurementUnit
}): React.ReactElement {
  return (
    <NumberControl
      {...props}
      format={new FractionDigits(props.field.decimals).toFormat()}
      scale={new SameUnitScale()}
      {...Affixes.fromField(props.field).around(unit.marker())}
    />
  )
}
