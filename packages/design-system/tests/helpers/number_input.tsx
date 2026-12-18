import type React from 'react'
import { useState } from 'react'
import { Field } from '@base-ui/react/field'

import { NumberInput } from '../../src/main.ts'

/** The two number inputs: with the step buttons, and with none. */
export const stepperModes = [
  { steppers: true, name: 'on' },
  { steppers: false, name: 'off' },
]

/**
 * Render a controlled `NumberInput` with a visible label. Show each value
 * received by `onValueChange` as JSON in the element with test ID `value`.
 */
export function ControlledNumberInput({
  label,
  initial,
  ...props
}: { label: string; initial: number | null } & Omit<
  React.ComponentProps<typeof NumberInput>,
  'value' | 'onValueChange'
>) {
  const [value, setValue] = useState<number | null>(initial)

  return (
    <Field.Root>
      <Field.Label>{label}</Field.Label>
      <NumberInput value={value} onValueChange={(next) => setValue(next)} {...props} />
      <output data-testid="value">{JSON.stringify(value)}</output>
    </Field.Root>
  )
}
