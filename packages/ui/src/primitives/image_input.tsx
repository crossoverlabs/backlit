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
import { Input } from '@backlit/shadcn-design-system'

import type { FieldInputProps } from '../types.ts'

/**
 * Edits an image field as its URL, on one line with the URL keyboard
 * ([[0202]]). An upload is a later record. The control is uncontrolled: it
 * registers its path and the DOM owns the text.
 */
export function ImageInput({ name, disabled }: FieldInputProps): React.ReactElement {
  const { register } = useFormContext()

  return <Input type="url" {...register(name, { disabled })} />
}
