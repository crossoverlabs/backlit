/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

import { FormControl } from '../form_control.tsx'
import { PlainText } from './plain_text.ts'
import type { FieldInputProps } from '../../types.ts'

/**
 * Show the current form value as plain text when no input is registered for this
 * field kind.
 */
export function FallbackInput({ name, disabled = false }: FieldInputProps): React.ReactNode {
  return (
    <FormControl
      name={name}
      disabled={disabled}
      render={(state) => <>{new PlainText(state.value).toString()}</>}
    />
  )
}
