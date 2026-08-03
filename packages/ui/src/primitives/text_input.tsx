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
import { Input, Textarea } from '@backlit/design-system'
import type { TextField, TextFormats } from '@backlit/contract'

import type { FieldInputProps } from '../types.ts'

/**
 * The input type each text format edits with. The format is a statement about
 * the value — this is only which keyboard and browser affordances fit it, so
 * an unlisted format falls back to a plain text input.
 */
const INPUT_TYPES: Partial<Record<TextFormats, string>> = {
  email: 'email',
  url: 'url',
  phone: 'tel',
}

/**
 * Edits a `text` field. The `inputHint` decides the control — a single line by
 * default, a textarea when the field said so — and the format picks the input
 * type, so an email field gets the email keyboard on a phone.
 *
 * The control is uncontrolled: it registers its path with the form, the form's
 * initial values seed it, and the DOM owns it from then on.
 */
export function TextInput({ field, name }: FieldInputProps<TextField>): React.ReactElement {
  const { register } = useFormContext()

  if (field.inputHint === 'textarea') {
    return <Textarea {...register(name)} />
  }

  return <Input type={(field.format && INPUT_TYPES[field.format]) || 'text'} {...register(name)} />
}
