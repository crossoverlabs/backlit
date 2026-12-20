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
import { Checkbox, Switch } from '@usebacklit/design-system'

import type { FieldInputProps } from '../../../types.ts'
import { useFormControl } from '../use_form_control.ts'

/** Edit a boolean with a checkbox, or a switch when `variant` is `'toggle'`. */
export function BooleanInput({
  field,
  name,
  disabled = false,
}: FieldInputProps<Extract<BooleanField, { role: 'input' }>>): React.ReactElement {
  const state = useFormControl(name, disabled)
  const Control = field.variant === 'toggle' ? Switch : Checkbox

  return (
    <Control
      checked={Boolean(state.value)}
      disabled={state.disabled}
      inputRef={state.ref}
      name={state.name}
      onBlur={state.onBlur}
      onCheckedChange={state.onChange}
    />
  )
}
