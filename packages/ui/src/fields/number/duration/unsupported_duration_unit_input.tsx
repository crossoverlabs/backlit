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
import { useReportDefect } from '@usebacklit/ui-core'

import { DurationInputUnit } from './duration_input_unit.ts'
import { KnownDurationInput } from './known_duration_input.tsx'
import type { FieldInputProps } from '../../../types.ts'

/**
 * Report an unsupported input unit such as milliseconds and use minutes
 * for editing. Keep the original storage unit.
 */
export function UnsupportedDurationUnitInput(
  props: FieldInputProps<Extract<NumberField, { role: 'input'; format: 'duration' }>>
): React.ReactElement {
  const { field } = props

  useReportDefect(
    `field "${field.name}" does not support the input unit ${JSON.stringify(field.inputUnit)}. Using minutes.`
  )

  return <KnownDurationInput {...props} unit={DurationInputUnit.fallback(field)} />
}
