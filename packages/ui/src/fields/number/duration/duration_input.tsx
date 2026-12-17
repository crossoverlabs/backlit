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

import { DurationInputUnit } from './duration_input_unit.ts'
import { KnownDurationInput } from './known_duration_input.tsx'
import { MissingDurationInput } from './missing_duration_input.tsx'
import type { FieldInputProps } from '../../../types.ts'

/**
 * Edits a length of time. It chooses by the input unit of the field. A unit
 * that a duration does not edit in edits in `minute`, and reports a defect
 * once. Each other duration edits in its input unit, `minute` by default.
 */
export function DurationInput(
  props: FieldInputProps<Extract<NumberField, { role: 'input'; format: 'duration' }>>
): React.ReactElement {
  const unit = DurationInputUnit.fromField(props.field)

  if (unit === undefined) {
    return <MissingDurationInput {...props} />
  }
  return <KnownDurationInput {...props} unit={unit} />
}
