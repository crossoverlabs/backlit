/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { Controller, useFormContext } from 'react-hook-form'
import type { BooleanField } from '@usebacklit/protocol'
import { Checkbox, Switch } from '@usebacklit/design-system'

import type { FieldInputProps } from '../types.ts'

/** Edits a boolean with the input variant of the field. The default variant is `checkbox`. */
export function BooleanInput({
  field,
  name,
  disabled = false,
}: FieldInputProps<Extract<BooleanField, { role: 'input' }>>): React.ReactElement {
  const { control } = useFormContext()

  return (
    <Controller
      control={control}
      name={name}
      disabled={disabled}
      render={({ field: wiring }) =>
        field.variant === 'toggle' ? (
          <Switch
            checked={Boolean(wiring.value)}
            disabled={wiring.disabled}
            inputRef={wiring.ref}
            name={wiring.name}
            onBlur={wiring.onBlur}
            onCheckedChange={wiring.onChange}
          />
        ) : (
          <Checkbox
            checked={Boolean(wiring.value)}
            disabled={wiring.disabled}
            inputRef={wiring.ref}
            name={wiring.name}
            onBlur={wiring.onBlur}
            onCheckedChange={wiring.onChange}
          />
        )
      }
    />
  )
}
