/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { Controller, useFormContext } from 'react-hook-form'
import type { BooleanField } from '@backlit/contract'
import { Checkbox, Switch } from '@backlit/shadcn-design-system'

import type { FieldInputProps } from '../types.ts'

/** Edits a boolean with the checkbox or toggle variant selected by the field. */
export function BooleanInput({
  field,
  name,
  disabled,
}: FieldInputProps<BooleanField>): React.ReactElement {
  const { control } = useFormContext()

  return (
    <Controller
      control={control}
      name={name}
      disabled={disabled}
      render={({ field: wiring }) =>
        field.inputVariant === 'toggle' ? (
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
