import type * as React from 'react'

import { EmptyNumberValue } from './empty_number_value.tsx'
import { FilledNumberValue } from './filled_number_value.tsx'

/**
 * Use tabular digits so numbers line up in a column. Pass `format` to
 * `Intl.NumberFormat` with the browser locale. The default format shows up
 * to three decimal places and uses the locale’s minus sign.
 *
 * The prefix and suffix share the number’s color. For example, the suffix
 * "/ month" produces "$49.00 / month". A non-neutral tone sets `data-tone`
 * and uses `--tone-foreground`. Neutral values inherit the text color.
 *
 * Show a muted dash for `null`, without a tone, prefix or suffix.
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
