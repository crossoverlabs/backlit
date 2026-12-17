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

import { KnownUnitInput } from './known_unit_input.tsx'
import { MeasurementUnit } from './measurement_unit.ts'
import { UnitInputFallback } from './unit_input_fallback.tsx'
import type { FieldInputProps } from '../../../types.ts'

/**
 * Show the unit label if `Intl.NumberFormat` supports the unit. Otherwise,
 * report a defect and use the plain number format.
 */
export function UnitInput(
  props: FieldInputProps<Extract<NumberField, { role: 'input'; format: 'unit' }>>
): React.ReactElement {
  const unit = MeasurementUnit.fromField(props.field)

  if (unit === undefined) {
    return <UnitInputFallback {...props} />
  }
  return <KnownUnitInput {...props} unit={unit} />
}
