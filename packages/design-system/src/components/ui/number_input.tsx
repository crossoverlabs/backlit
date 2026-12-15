import type * as React from 'react'
import type { NumberField as NumberFieldPrimitive } from '@base-ui/react/number-field'

import { PlainNumberInput } from './plain_number_input.tsx'
import { SteppedNumberInput } from './stepped_number_input.tsx'

/**
 * A number input on Base UI `NumberField`, with an up button and a down
 * button stacked inside it on the right. The arrow keys step the value too.
 *
 * It takes the props of the Base UI root, such as `value`, `onValueChange`,
 * `format`, `locale`, `min`, `max`, `step`, `allowOutOfRange` and `disabled`.
 * A cleared input gives `null` to `onValueChange`. Inside a Base UI `Field`,
 * it takes the label of the field.
 *
 * With `format.maximumFractionDigits` at 0, the input takes only whole
 * numbers: it refuses the key of the decimal mark of the locale, such as "."
 * in en-US and "," in de-DE. A pasted fraction is rounded by Base UI.
 *
 * With `min` at 0 or more, the input refuses the key of the minus sign.
 *
 * With `steppers={false}`, the input has no step buttons, and the arrow keys
 * do not step the value. Use it for a number that is not a quantity, such as
 * an order number. `monospace` draws the value in the monospace font.
 *
 * `prefix` is a fixed text before the value, such as "$", and `suffix` is a
 * fixed text after the value, such as "%" or "kg". Each one shows in the
 * muted colour. It is outside the text that the person edits, so the value
 * does not hold it. The input names it as its description.
 */
function NumberInput({
  steppers = true,
  ...props
}: Omit<React.ComponentProps<typeof NumberFieldPrimitive.Root>, 'children' | 'render'> & {
  steppers?: boolean | undefined
  monospace?: boolean | undefined
  prefix?: string | undefined
  suffix?: string | undefined
}) {
  if (steppers) {
    return <SteppedNumberInput data-slot="number-input" {...props} />
  }

  return <PlainNumberInput data-slot="number-input" {...props} />
}

export { NumberInput }
