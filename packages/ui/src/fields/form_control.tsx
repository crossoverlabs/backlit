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

/** The state of one value of the form, as plain props for the component that draws it. */
export interface FormControlState {
  value: unknown
  name: string
  disabled: boolean
  ref: (element: HTMLElement | null) => void
  onBlur: () => void
  onChange: (value: unknown) => void
}

/**
 * Connects one value of the form to the component that draws it. It is the
 * one component of `ui` that reads the form library. `render` gets the value
 * and the callbacks of the form as plain props.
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
