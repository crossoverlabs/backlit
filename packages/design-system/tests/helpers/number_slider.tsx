import type React from 'react'
import { useState } from 'react'
import { Field } from '@base-ui/react/field'

import { NumberSlider } from '../../src/main.ts'

/**
 * Render a controlled `NumberSlider` with a visible label. Show each value
 * received by `onValueChange` as JSON in the element with test ID `value`.
 */
export function ControlledNumberSlider({
  label,
  initial,
  ...props
}: { label: string; initial: number | null } & Omit<
  React.ComponentProps<typeof NumberSlider>,
  'value' | 'onValueChange'
>) {
  const [value, setValue] = useState<number | null>(initial)

  return (
    <Field.Root>
      <Field.Label>{label}</Field.Label>
      <NumberSlider value={value} onValueChange={(next) => setValue(next)} {...props} />
      <output data-testid="value">{JSON.stringify(value)}</output>
    </Field.Root>
  )
}
