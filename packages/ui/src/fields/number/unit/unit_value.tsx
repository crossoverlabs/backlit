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

import { KnownUnitValue } from './known_unit_value.tsx'
import { MeasurementUnit } from './measurement_unit.ts'
import { MissingUnitValue } from './missing_unit_value.tsx'
import type { NumberFormatValueProps } from '../number_text.ts'

/**
 * A measurement. It chooses by the value and the unit of the field. A value
 * that is not a number draws as "—". A measurement with no unit, or with a
 * name that `Intl.NumberFormat` does not know, draws as "—", and reports a
 * defect once. Each other measurement shows with the short form of its unit.
 */
export function UnitValue({
  text: Text,
  ...props
}: NumberFormatValueProps<Extract<NumberField, { format: 'unit' }>>): React.ReactNode {
  const unit = MeasurementUnit.fromField(props.field)

  if (typeof props.value !== 'number') {
    return <Text value={null} />
  }
  if (unit === undefined) {
    return <MissingUnitValue fieldName={props.field.name} text={Text} />
  }
  return <KnownUnitValue {...props} text={Text} value={props.value} unit={unit} />
}
