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
 * A number input labelled "Stock" that keeps its value in state, as an app
 * does. It shows each value that `onValueChange` gives as JSON in the element
 * with the test id `value`.
 */
export function StockInput({
  initial,
  ...props
}: { initial: number | null } & Omit<
  React.ComponentProps<typeof NumberInput>,
  'value' | 'onValueChange'
>) {
  const [value, setValue] = useState<number | null>(initial)

  return (
    <Field.Root>
      <Field.Label>Stock</Field.Label>
      <NumberInput value={value} onValueChange={(next) => setValue(next)} {...props} />
      <output data-testid="value">{JSON.stringify(value)}</output>
    </Field.Root>
  )
}
