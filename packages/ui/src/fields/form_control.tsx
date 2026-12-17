/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { Controller, useFormContext } from 'react-hook-form'

/** The current field value and the props needed to edit it. */
export interface FormControlState {
  value: unknown
  name: string
  disabled: boolean
  ref: (element: HTMLElement | null) => void
  onBlur: () => void
  onChange: (value: unknown) => void
}

/**
 * Connect a field to the form library. Pass its state and callbacks to `render`
 * so input components can use plain props.
 */
export function FormControl({
  name,
  disabled,
  render,
}: {
  name: string
  disabled: boolean
  render: (state: FormControlState) => React.ReactElement
}): React.ReactElement {
  const { control } = useFormContext()

  return (
    <Controller
      control={control}
      name={name}
      disabled={disabled}
      render={({ field }) =>
        render({
          value: field.value,
          name: field.name,
          disabled: Boolean(field.disabled),
          ref: field.ref,
          onBlur: field.onBlur,
          onChange: field.onChange,
        })
      }
    />
  )
}
