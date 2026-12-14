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
import { useDefect } from '@usebacklit/ui-core'

import { DurationInputUnit } from './duration_input_unit.ts'
import { KnownDurationInput } from './known_duration_input.tsx'
import type { FieldInputProps } from '../../../types.ts'

/**
 * A duration with an input unit that a duration does not edit in, such as
 * `millisecond`. It edits in `minute`, and reports a defect once.
 */
export function MissingDurationInput(
  props: FieldInputProps<Extract<NumberField, { role: 'input'; format: 'duration' }>>
): React.ReactElement {
  const { field } = props

  useDefect(
    `a duration in field "${field.name}" has the input unit ${JSON.stringify(field.inputUnit)}; using minute as fallback.`
  )

  return <KnownDurationInput {...props} unit={DurationInputUnit.fallback(field)} />
}
