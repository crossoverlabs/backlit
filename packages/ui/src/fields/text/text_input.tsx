/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { TextField } from '@usebacklit/protocol'

import { TextAreaInput } from './text_area_input.tsx'
import { TextLineInput } from './text_line_input.tsx'
import type { FieldInputProps } from '../../types.ts'

/** Use a single-line input unless the field requests a textarea. */
export function TextInput({
  field,
  name,
  disabled = false,
}: FieldInputProps<Extract<TextField, { role: 'input' }>>): React.ReactElement {
  switch (field.variant) {
    case 'textarea':
      return <TextAreaInput name={name} disabled={disabled} />
    default:
      return <TextLineInput name={name} disabled={disabled} />
  }
}
