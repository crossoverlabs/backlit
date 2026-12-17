import type * as React from 'react'

import { EmptyNumberValue } from './empty_number_value.tsx'
import { FilledNumberValue } from './filled_number_value.tsx'

/**
 * A number, in the sans font with tabular figures, so the figures of a
 * column line up. `format` goes to `Intl.NumberFormat` in the locale of the
 * browser. With no `format`, the number shows up to 3 fraction digits, and a
 * negative number shows the sign of the locale.
 *
 * `tone` gives the meaning of the colour, such as `warning` for low stock.
 * The number writes it as `data-tone`, and draws in `--tone-foreground`. A
 * `neutral` tone draws as normal text, so the number writes no `data-tone`
 * for it.
 *
 * `prefix` and `suffix` are free text around the formatted value, joined
 * with a space in the same colour, the tone too: the suffix "/ month" draws
 * "$49.00 / month".
 *
 * `null` draws "—" alone in the muted colour, with no prefix and no suffix,
 * so an empty value reads apart from zero. It has no tone.
 */
function NumberValue({
  value,
  format,
  tone,
  prefix,
  suffix,
  ...props
}: Omit<React.ComponentProps<'span'>, 'children' | 'prefix'> & {
  value: number | null
  format?: Intl.NumberFormatOptions | undefined
  tone?: string | undefined
  prefix?: string | undefined
  suffix?: string | undefined
}) {
  if (value === null) {
    return <EmptyNumberValue data-slot="number-value" {...props} />
  }

  return (
    <FilledNumberValue
      data-slot="number-value"
      value={value}
      format={format}
      tone={tone}
      prefix={prefix}
      suffix={suffix}
      {...props}
    />
  )
}

export { NumberValue }
