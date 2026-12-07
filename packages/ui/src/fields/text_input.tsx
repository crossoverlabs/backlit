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
import type { TextField } from '@usebacklit/protocol'
import { Input, Textarea } from '@usebacklit/design-system'

import type { FieldInputProps } from '../types.ts'

/** Edits a text value with the input variant of the field. The default variant is `input`. */
export function TextInput({
  field,
  name,
  disabled = false,
}: FieldInputProps<Extract<TextField, { role: 'input' }>>): React.ReactElement {
  const { control } = useFormContext()

  return (
    <Controller
      control={control}
      name={name}
      disabled={disabled}
      render={({ field: wiring }) => {
        const value = typeof wiring.value === 'string' ? wiring.value : ''

        if (field.variant === 'textarea') {
          return (
            <Textarea
              ref={wiring.ref}
              name={wiring.name}
              value={value}
              disabled={Boolean(wiring.disabled)}
              onBlur={wiring.onBlur}
              onChange={(event) => wiring.onChange(event.target.value)}
            />
          )
        }

        return (
          <Input
            ref={wiring.ref}
            name={wiring.name}
            value={value}
            disabled={Boolean(wiring.disabled)}
            onBlur={wiring.onBlur}
            onChange={(event) => wiring.onChange(event.target.value)}
          />
        )
      }}
    />
  )
}
