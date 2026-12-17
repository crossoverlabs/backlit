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
import { NumberControl } from '../number_control.tsx'
import type { DurationInputUnit } from './duration_input_unit.ts'
import type { FieldInputProps } from '../../../types.ts'

/**
 * Show the duration in the input unit. For example, 5,400 seconds appears
 * as 90 min. The limits use the stored unit and the step uses the input
 * unit. A suffix can extend the label, as in "min per week".
 */
export function KnownDurationInput({
  unit,
  ...props
}: FieldInputProps<Extract<NumberField, { role: 'input'; format: 'duration' }>> & {
  unit: DurationInputUnit
}): React.ReactElement {
  return (
    <NumberControl
      {...props}
      format={{}}
      scale={unit}
      {...Affixes.fromField(props.field).wrapMarkers(unit.marker())}
    />
  )
}
