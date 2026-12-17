/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { NumberField, NumberPlainOptions } from '@usebacklit/protocol'
import { NumberSlider, NumberValue } from '@usebacklit/design-system'

import { FormControl } from '../../form_control.tsx'
import { NumberFormatValue } from '../number_format_value.tsx'
import type { NumberScale } from '../number_scale.ts'

/**
 * Convert the form value to the slider’s unit. The limits and step already
 * use that unit. Show the formatted value and its affixes alongside the slider.
 *
 * For an empty field, leave the label blank and place the thumb at `min`.
 * Keep the original form value, even when it is null or outside the range,
 * until the user moves the thumb.
 */
export function RangedNumberSlider({
  field,
  name,
  disabled = false,
  scale,
  min,
  max,
}: {
  field: Extract<NumberField, { role: 'input' }>
  name: string
  disabled?: boolean | undefined
  scale: NumberScale
  min: number
  max: number
}): React.ReactElement {
  const { prefix, suffix }: NumberPlainOptions = field

  return (
    <FormControl
      name={name}
      disabled={disabled}
      render={(state) => {
        const value = typeof state.value === 'number' ? state.value : null

        return (
          <NumberSlider
            inputRef={state.ref}
            name={state.name}
            value={scale.toDisplayValue(value)}
            disabled={state.disabled}
            min={min}
            max={max}
            step={field.step}
            valueText={
              value === null ? undefined : (
                <NumberFormatValue
                  field={field}
                  value={value}
                  numberDisplay={NumberValue}
                  prefix={prefix}
                  suffix={suffix}
                />
              )
            }
            onBlur={state.onBlur}
            onValueChange={(inputValue) => state.onChange(scale.toFormValue(inputValue))}
          />
        )
      }}
    />
  )
}
