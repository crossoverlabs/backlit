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
import { MissingUnitInput } from './missing_unit_input.tsx'
import type { FieldInputProps } from '../../../types.ts'

/**
 * Edits a measurement. It chooses by the unit of the field. A measurement
 * with no unit of `Intl.NumberFormat` edits as a plain number, and reports
 * a defect once. Each other measurement edits with the label of its unit as
 * a fixed marker.
 */
export function UnitInput(
  props: FieldInputProps<Extract<NumberField, { role: 'input'; format: 'unit' }>>
): React.ReactElement {
  const unit = MeasurementUnit.fromField(props.field)

  if (unit === undefined) {
    return <MissingUnitInput {...props} />
  }
  return <KnownUnitInput {...props} unit={unit} />
}
