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
 * Edits a number in the form with the slider of `design-system`. `min` and
 * `max` are already in the unit of the input, and `step` of the field is in
 * that unit too. The scale converts the value.
 *
 * The value row shows the value in the form in the format of the field, as
 * the detail role shows it, with the free text of the field: "15%",
 * "$2,000.00 / month". With no value, the row is
 * empty, the thumb sits at `min`, and the form keeps `null` until the person
 * moves the thumb. A value outside `min` and `max` stays in the form until
 * the person moves the thumb.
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
            value={scale.toShown(value)}
            disabled={state.disabled}
            min={min}
            max={max}
            step={field.step}
            valueText={
              value === null ? undefined : (
                <NumberFormatValue
                  field={field}
                  value={value}
                  text={NumberValue}
                  prefix={prefix}
                  suffix={suffix}
                />
              )
            }
            onBlur={state.onBlur}
            onValueChange={(shown) => state.onChange(scale.toValue(shown))}
          />
        )
      }}
    />
  )
}
