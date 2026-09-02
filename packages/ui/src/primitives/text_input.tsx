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
import type { TextDisplayVariant, TextField } from '@backlit/contract'
import { Input, Textarea } from '@backlit/design-system'

import type { FieldInputProps } from '../types.ts'

/**
 * The input type each text display variant edits with. The variant is a statement about
 * the value — this is only which keyboard and browser affordances fit it, so
 * the value. An unlisted variant falls back to a plain text input.
 */
const INPUT_TYPES: Partial<Record<Extract<TextDisplayVariant, string>, string>> = {
  email: 'email',
  url: 'url',
  phone: 'tel',
}

/** The input type for a field's variant; a link or unlisted variant edits as plain text. */
function inputTypeOf(field: TextField): string {
  const variant = field.displayVariant
  return (typeof variant === 'string' && INPUT_TYPES[variant]) || 'text'
}

/**
 * Edits a `text` field. The `inputVariant` decides the control — a single line
 * by default, a textarea when the field said so. The display variant picks the
 * input type, so an email field gets the email keyboard on a phone.
 *
 * The controls are uncontrolled: they register their path with the form, the
 * form's initial values seed them, and the DOM owns them from then on.
 * `disabled` goes to the form with the registration, so the form leaves the
 * value out of the payload ([[0152]]).
 */
export function TextInput({
  field,
  name,
  disabled,
}: FieldInputProps<TextField>): React.ReactElement {
  const { register } = useFormContext()

  if (field.inputVariant === 'textarea') {
    return <Textarea {...register(name, { disabled })} />
  }

  return <Input type={inputTypeOf(field)} {...register(name, { disabled })} />
}
