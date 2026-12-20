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
import { NumberInput as DesignSystemNumberInput, NumberSlider } from '@usebacklit/design-system'
import { useReportDefect } from '@usebacklit/ui-core'

import { NumberFormatter, type ResolvedNumberInput } from '../../../formatters/number_formatter.ts'
import type { FieldInputProps } from '../../../types.ts'
import { useFormControl } from '../use_form_control.ts'
import { NumberFormatValue } from './number_format_value.tsx'

function NumberInputControl({
  config,
  name,
  disabled,
}: {
  config: ResolvedNumberInput
  name: string
  disabled: boolean
}): React.ReactElement {
  const state = useFormControl(name, disabled)
  const { field } = config

  return (
    <DesignSystemNumberInput
      inputRef={state.ref}
      name={state.name}
      value={config.toDisplayValue(typeof state.value === 'number' ? state.value : null)}
      disabled={state.disabled}
      format={config.format}
      min={config.min}
      max={config.max}
      step={field.step}
      allowOutOfRange={field.allowOutOfRange}
      steppers={config.steppers}
      monospace={config.monospace}
      prefix={config.prefix}
      suffix={config.suffix}
      onBlur={state.onBlur}
      onValueChange={(value) => state.onChange(config.toFormValue(value))}
    />
  )
}

function NumberSliderControl({
  config,
  name,
  disabled,
  min,
  max,
}: {
  config: ResolvedNumberInput
  name: string
  disabled: boolean
  min: number
  max: number
}): React.ReactElement {
  const state = useFormControl(name, disabled)
  const { field } = config
  const { prefix, suffix }: NumberPlainOptions = field
  const value = typeof state.value === 'number' ? state.value : null

  return (
    <NumberSlider
      inputRef={state.ref}
      name={state.name}
      value={config.toDisplayValue(value)}
      disabled={state.disabled}
      min={min}
      max={max}
      step={field.step}
      valueText={
        value === null ? undefined : (
          <NumberFormatValue field={field} value={value} prefix={prefix} suffix={suffix} />
        )
      }
      onBlur={state.onBlur}
      onValueChange={(inputValue) => state.onChange(config.toFormValue(inputValue))}
    />
  )
}

/**
 * Edit a number according to its format and variant. Renders a slider when
 * `variant === 'slider'` and both `min` and `max` are defined; otherwise falls
 * back to a number input (reporting a defect if slider limits are missing).
 */
export function NumberInput({
  field,
  name,
  disabled = false,
}: FieldInputProps<Extract<NumberField, { role: 'input' }>>): React.ReactElement {
  const isSliderRequested = field.variant === 'slider'
  const hasSliderLimits = field.min !== undefined && field.max !== undefined
  const isSlider = isSliderRequested && hasSliderLimits

  const config = new NumberFormatter(field).resolveInput({ includeMarkers: !isSlider })

  useReportDefect(config.defect)
  useReportDefect(
    isSliderRequested && !hasSliderLimits
      ? `the slider for "${field.name}" requires both min and max. Using a number input.`
      : undefined
  )

  if (isSlider && config.min !== undefined && config.max !== undefined) {
    return (
      <NumberSliderControl
        config={config}
        name={name}
        disabled={disabled}
        min={config.min}
        max={config.max}
      />
    )
  }

  return <NumberInputControl config={config} name={name} disabled={disabled} />
}
