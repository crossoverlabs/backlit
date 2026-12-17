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
import { UnitValueFallback } from './unit_value_fallback.tsx'
import type { NumberFormatValueProps } from '../number_display_component.ts'

/**
 * Show a dash for a missing or nonnumeric value. If the value is numeric,
 * check the unit before formatting it with `Intl.NumberFormat`.
 */
export function UnitValue({
  numberDisplay: NumberDisplay,
  ...props
}: NumberFormatValueProps<Extract<NumberField, { format: 'unit' }>>): React.ReactNode {
  const unit = MeasurementUnit.fromField(props.field)

  if (typeof props.value !== 'number') {
    return <NumberDisplay value={null} />
  }
  if (unit === undefined) {
    return <UnitValueFallback fieldName={props.field.name} numberDisplay={NumberDisplay} />
  }
  return <KnownUnitValue {...props} numberDisplay={NumberDisplay} value={props.value} unit={unit} />
}
