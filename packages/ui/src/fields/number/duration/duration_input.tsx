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
import { UnsupportedDurationUnitInput } from './unsupported_duration_unit_input.tsx'
import type { FieldInputProps } from '../../../types.ts'

/**
 * Use the configured input unit or default to minutes. Report unsupported
 * units and fall back to minutes.
 */
export function DurationInput(
  props: FieldInputProps<Extract<NumberField, { role: 'input'; format: 'duration' }>>
): React.ReactElement {
  const unit = DurationInputUnit.fromField(props.field)

  if (unit === undefined) {
    return <UnsupportedDurationUnitInput {...props} />
  }
  return <KnownDurationInput {...props} unit={unit} />
}
