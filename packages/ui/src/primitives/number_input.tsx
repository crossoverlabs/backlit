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

/** Edits a number field and submits a number rather than the input's text. */
export function NumberInput({ field, name }: FieldInputProps<NumberField>): React.ReactElement {
  const { register } = useFormContext()

  return <Input type="number" step={field.step} {...register(name, { valueAsNumber: true })} />
}
