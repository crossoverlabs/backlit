/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { useController, useFormContext } from 'react-hook-form'

/** The current field value and callbacks needed to edit a form field. */
export type FormControlState = {
  value: unknown
  name: string
  disabled: boolean
  ref: (element: HTMLElement | null) => void
  onBlur: () => void
  onChange: (value: unknown) => void
}

/**
 * Connect a field to `react-hook-form` and return plain value/callback props
 * so field inputs do not import the form library directly.
 */
export function useFormControl(name: string, disabled: boolean): FormControlState {
  const { control } = useFormContext()
  const { field } = useController({ control, name, disabled })

  return {
    value: field.value,
    name: field.name,
    disabled: Boolean(field.disabled),
    ref: field.ref,
    onBlur: field.onBlur,
    onChange: field.onChange,
  }
}
