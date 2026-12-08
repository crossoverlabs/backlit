/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { NumberField } from '@usebacklit/protocol'
import { NumberInput } from '@usebacklit/design-system'

import { FormControl } from '../form_control.tsx'
import type { NumberScale } from './number_scale.ts'

/**
 * The props that the input component of each format gives to
 * `NumberControl`: its `Intl.NumberFormat` options, its scale and its fixed
 * markers.
 */
export type NumberControlProps = {
  field: Extract<NumberField, { role: 'input' }>
  name: string
  disabled?: boolean | undefined
  format: Intl.NumberFormatOptions
  scale: NumberScale
  steppers?: boolean | undefined
  monospace?: boolean | undefined
  prefix?: string | undefined
  suffix?: string | undefined
}

/**
 * Edits a number in the form with the number input of `design-system`. Each
 * format gives its `Intl.NumberFormat` options, its scale and its fixed
 * markers. `min`, `max`, `step` and `allowOutOfRange` of the field go to the
 * input. The scale converts the value and the limits, and not `step`. The
 * form holds a number, or `null` when the person clears the input.
 */
export function NumberInputControl({
  field,
  name,
  disabled = false,
  format,
  scale,
  steppers,
  monospace,
  prefix,
  suffix,
}: NumberControlProps): React.ReactElement {
  return (
    <FormControl
      name={name}
      disabled={disabled}
      render={(state) => (
        <NumberInput
          inputRef={state.ref}
          name={state.name}
          value={scale.toShown(typeof state.value === 'number' ? state.value : null)}
          disabled={state.disabled}
          format={format}
          min={scale.toLimit(field.min)}
          max={scale.toLimit(field.max)}
          step={field.step}
          allowOutOfRange={field.allowOutOfRange}
          steppers={steppers}
          monospace={monospace}
          prefix={prefix}
          suffix={suffix}
          onBlur={state.onBlur}
          onValueChange={(value) => state.onChange(scale.toValue(value))}
        />
      )}
    />
  )
}
