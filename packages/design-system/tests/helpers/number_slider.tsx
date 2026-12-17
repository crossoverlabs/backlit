import type React from 'react'
import { useState } from 'react'
import { Field } from '@base-ui/react/field'

import { NumberSlider } from '../../src/main.ts'

/**
 * A number slider labelled "Hours" that keeps its value in state, as an app
 * does. It shows each value that `onValueChange` gives as JSON in the element
 * with the test id `value`, and the value in the value row.
 */
export function HoursSlider({
  initial,
  ...props
}: { initial: number | null } & Omit<
  React.ComponentProps<typeof NumberSlider>,
  'value' | 'onValueChange' | 'valueText'
>) {
  const [value, setValue] = useState<number | null>(initial)

  return (
    <Field.Root>
      <Field.Label>Hours</Field.Label>
      <NumberSlider
        value={value}
        onValueChange={(next) => setValue(next)}
        valueText={value === null ? undefined : `${value} h`}
        {...props}
      />
      <output data-testid="value">{JSON.stringify(value)}</output>
    </Field.Root>
  )
}
