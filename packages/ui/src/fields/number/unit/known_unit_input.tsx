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
 * Place the short unit label according to the locale. The label can span
 * both sides of the value. For example, Swahili places "km" before the
 * number and "/saa" after it for kilometers per hour.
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
      {...Affixes.fromField(props.field).wrapMarkers(unit.marker())}
    />
  )
}
