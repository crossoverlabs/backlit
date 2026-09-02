/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { useFormContext } from 'react-hook-form'
import type { NumberField } from '@backlit/contract'
import { Input } from '@backlit/design-system'

import type { FieldInputProps } from '../types.ts'

/**
 * The store value for a number input's text: a number, or `undefined` for an
 * empty input. React-hook-form's own `valueAsNumber` writes `NaN` for an
 * empty input, which a condition reads as filled and JSON sends as `null`.
 * `undefined` leaves the key out of the payload instead.
 */
function toStoreValue(value: unknown): number | undefined {
  return value === '' ? undefined : Number(value)
}

/** Edits a number field and submits a number rather than the input's text. */
export function NumberInput({
  field,
  name,
  disabled,
}: FieldInputProps<NumberField>): React.ReactElement {
  const { register } = useFormContext()

  return (
    <Input
      type="number"
      step={field.step}
      {...register(name, { setValueAs: toStoreValue, disabled })}
    />
  )
}
