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
import { Input } from '@backlit/shadcn-design-system'

import type { FieldInputProps } from '../types.ts'

function toStoreValue(value: unknown): number | undefined {
  return value === '' ? undefined : Number(value)
}

/**
 * The step a field edits by: its own `step` when it has one, else the unit
 * of its decimals ([[0167]]), one for zero and a hundredth for two, else one
 * for an integer ([[0166]]) or an identifier ([[0199]]), else the browser's
 * default. Every format edits the number as it is on the wire.
 */
function stepOf(field: NumberField): number | undefined {
  if (field.step !== undefined) {
    return field.step
  }

  const decimals = 'decimals' in field ? field.decimals : undefined
  if (decimals !== undefined) {
    return 10 ** -decimals
  }

  return field.format === 'integer' || field.format === 'identifier' ? 1 : undefined
}

/**
 * Edits a `number` field. The control is uncontrolled: it registers its
 * path with the form, the form's initial values seed it, and the DOM owns
 * it from then on. An empty box reads as no value, not as zero.
 */
export function NumberInput({
  field,
  name,
  disabled,
}: FieldInputProps<NumberField>): React.ReactElement {
  const { register } = useFormContext()

  // An identifier edits in the mono font it displays in ([[0199]]).
  const className = field.format === 'identifier' ? 'font-mono' : undefined

  return (
    <Input
      type="number"
      step={stepOf(field)}
      className={className}
      {...register(name, { setValueAs: toStoreValue, disabled })}
    />
  )
}
