/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { BooleanField } from '@usebacklit/protocol'

import { BooleanCheckboxInput } from './boolean_checkbox_input.tsx'
import { BooleanToggleInput } from './boolean_toggle_input.tsx'
import type { FieldInputProps } from '../../types.ts'

/**
 * Edits a boolean. `checkbox` is the default, and a variant that this
 * component does not know draws as `checkbox`.
 */
export function BooleanInput({
  field,
  name,
  disabled = false,
}: FieldInputProps<Extract<BooleanField, { role: 'input' }>>): React.ReactElement {
  switch (field.variant) {
    case 'toggle':
      return <BooleanToggleInput name={name} disabled={disabled} />
    default:
      return <BooleanCheckboxInput name={name} disabled={disabled} />
  }
}
