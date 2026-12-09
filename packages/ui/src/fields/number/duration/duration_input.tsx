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
import { NumberControl } from '../number_control.tsx'
import { DurationInputUnit } from './duration_input_unit.ts'
import type { FieldInputProps } from '../../../types.ts'

/**
 * Edits a length of time in `inputUnit`, `minute` by default, with the label
 * of the unit as a fixed marker: the form holds 5400 seconds, and the input
 * shows 90 and "min". The form holds a whole stored unit. `step` is in
 * `inputUnit`, and `min` and `max` are in the stored unit. A unit that a
 * duration does not edit in edits in `minute`, and reports a defect once.
 * The free text of the field joins the label on its own side: "min per
 * week".
 */
export function DurationInput(
  props: FieldInputProps<Extract<NumberField, { role: 'input'; format: 'duration' }>>
): React.ReactElement {
  const { onDefect } = useBacklit()
  const { field } = props
  const fieldUnit = DurationInputUnit.fromField(field)
  const isUnknownUnit = fieldUnit === undefined

  useEffect(() => {
    if (isUnknownUnit) {
      onDefect({
        message: `a duration in field "${field.name}" has the input unit ${JSON.stringify(field.inputUnit)}; editing it in minute.`,
      })
    }
  }, [isUnknownUnit, field.name, field.inputUnit, onDefect])

  const unit = fieldUnit ?? DurationInputUnit.fallback(field)

  return (
    <NumberControl
      {...props}
      format={{}}
      scale={unit}
      {...Affixes.fromField(field).around(unit.marker())}
    />
  )
}
