/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { TextField } from '@usebacklit/protocol'
import { Input, Textarea } from '@usebacklit/design-system'

import type { FieldInputProps } from '../../../types.ts'
import { useFormControl } from '../use_form_control.ts'

/** Edit text with a single-line input, or a textarea when `variant` is `'textarea'`. */
export function TextInput({
  field,
  name,
  disabled = false,
}: FieldInputProps<Extract<TextField, { role: 'input' }>>): React.ReactElement {
  const state = useFormControl(name, disabled)
  const Control = field.variant === 'textarea' ? Textarea : Input

  return (
    <Control
      ref={state.ref}
      name={state.name}
      value={typeof state.value === 'string' ? state.value : ''}
      disabled={state.disabled}
      onBlur={state.onBlur}
      onChange={(event) => state.onChange(event.target.value)}
    />
  )
}
