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
import type { BooleanField } from '@backlit/protocol'
import { Checkbox, Switch } from '@backlit/design-system'

import type { FieldInputProps } from '../types.ts'

/** Edits a boolean with the input variant of the field. The default variant is `checkbox`. */
export function BooleanInput({
  field,
  name,
  disabled = false,
  // oxlint-disable-next-line typescript/no-unnecessary-type-arguments -- `Field` is only `BooleanField` until more kinds come; the props name the kind on purpose.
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
