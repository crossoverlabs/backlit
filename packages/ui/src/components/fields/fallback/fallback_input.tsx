/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

import type { FieldInputProps } from '../../../types.ts'
import { useFormControl } from '../use_form_control.ts'
import { FallbackValue } from './fallback_value.tsx'

/**
 * Show the current form value as plain text when no input is registered for
 * this field kind.
 */
export function FallbackInput({ field, name, disabled = false }: FieldInputProps): React.ReactNode {
  const state = useFormControl(name, disabled)
  return <FallbackValue field={field} value={state.value} />
}
