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
 * Edits a length of time in a known input unit, with the label of the unit
 * as a fixed marker: the form holds 5400 seconds, and a `minute` input
 * shows 90 and "min". The form holds a whole stored unit. `step` is in the
 * input unit, and `min` and `max` are in the stored unit. The free text of
 * the field joins the label on its own side: "min per week".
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
      {...Affixes.fromField(props.field).around(unit.marker())}
    />
  )
}
