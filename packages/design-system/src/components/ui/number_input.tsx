import type * as React from 'react'
import type { NumberField as NumberFieldPrimitive } from '@base-ui/react/number-field'

import { NumberInputWithoutSteppers } from './number_input_without_steppers.tsx'
import { SteppedNumberInput } from './stepped_number_input.tsx'

/**
 * Use the step buttons or arrow keys to adjust the value. Set `steppers`
 * to false for identifiers such as order numbers to disable both controls.
 * Use `monospace` for fixed-width digits.
 *
 * The input accepts Base UI `NumberField` options and uses the label from
 * the enclosing `Field`. Clearing the input calls `onValueChange` with `null`.
 *
 * Set `format.maximumFractionDigits` to zero for whole numbers. The input
 * blocks the locale’s decimal separator and rounds pasted fractions.
 *
 * Prefixes and suffixes appear in muted text outside the editable value.
 * They also form part of the input’s accessible description.
 */
function NumberInput({
  steppers: hasSteppers = true,
  ...props
}: Omit<React.ComponentProps<typeof NumberFieldPrimitive.Root>, 'children' | 'render'> & {
  steppers?: boolean | undefined
  monospace?: boolean | undefined
  prefix?: string | undefined
  suffix?: string | undefined
}) {
  if (hasSteppers) {
    return <SteppedNumberInput data-slot="number-input" {...props} />
  }

  return <NumberInputWithoutSteppers data-slot="number-input" {...props} />
}

export { NumberInput }
