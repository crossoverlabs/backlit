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
import type { NumberField } from '@usebacklit/protocol'
import { NumberInput as NumberInputControl } from '@usebacklit/design-system'

import { numberFormatOptions } from './number_format.ts'
import type { FieldInputProps } from '../types.ts'

/**
 * Edits a number with the input variant of the field. The default variant is
 * `input`. A variant that this component does not know draws as `input`.
 *
 * The form holds a number, or `null` when the person clears the input.
 * `min`, `max`, `step` and `allowOutOfRange` of the field go to the input.
 * With `decimals`, the input rounds the typed value to that count.
 *
 * An `identifier` is monospace, and has no step buttons, because going from
 * 104213 to 104214 is another record. The arrow keys do not step it.
 */
export function NumberInput({
  field,
  name,
  disabled = false,
}: FieldInputProps<Extract<NumberField, { role: 'input' }>>): React.ReactElement {
  const { control } = useFormContext()

  return (
    <Controller
      control={control}
      name={name}
      disabled={disabled}
      render={({ field: wiring }) => (
        <NumberInputControl
          inputRef={wiring.ref}
          name={wiring.name}
          value={typeof wiring.value === 'number' ? wiring.value : null}
          disabled={Boolean(wiring.disabled)}
          format={numberFormatOptions(field)}
          min={field.min}
          max={field.max}
          step={field.step}
          allowOutOfRange={field.allowOutOfRange}
          steppers={field.format !== 'identifier'}
          monospace={field.format === 'identifier'}
          onBlur={wiring.onBlur}
          onValueChange={(value) => wiring.onChange(value)}
        />
      )}
    />
  )
}
