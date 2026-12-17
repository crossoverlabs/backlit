import type React from 'react'
import { useState } from 'react'
import { Field } from '@base-ui/react/field'

import { NumberSlider } from '../../src/main.ts'

/**
 * Render a controlled "Hours" slider. Show its current value above the
 * track and as JSON in the element with test ID `value`.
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
