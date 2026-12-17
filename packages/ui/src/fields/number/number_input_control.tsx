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
 * Each number format supplies a scale, formatting options and any fixed
 * labels for its control.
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
 * Convert the form value and limits to the input unit. The step already
 * uses that unit. Convert edits back to the stored unit and keep `null`
 * when the user clears the input.
 */
export function NumberInputControl({
  field,
  name,
  disabled = false,
  format,
  scale,
  steppers: hasSteppers,
  monospace: isMonospace,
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
          value={scale.toDisplayValue(typeof state.value === 'number' ? state.value : null)}
          disabled={state.disabled}
          format={format}
          min={scale.toInputLimit(field.min)}
          max={scale.toInputLimit(field.max)}
          step={field.step}
          allowOutOfRange={field.allowOutOfRange}
          steppers={hasSteppers}
          monospace={isMonospace}
          prefix={prefix}
          suffix={suffix}
          onBlur={state.onBlur}
          onValueChange={(value) => state.onChange(scale.toFormValue(value))}
        />
      )}
    />
  )
}
