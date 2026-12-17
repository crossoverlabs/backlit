import type * as React from 'react'

import { FormattedNumber } from '../../number/formatted_number.ts'
import { CompactNumberWithTooltip } from './compact_number_with_tooltip.tsx'
import { NumberValue } from './number_value.tsx'

/**
 * Display a localized abbreviation such as "12.5K" for 12,480 in en-US.
 * Hover or focus to see the full value. By default, the compact form uses
 * at most one decimal place. Significant digit options can override this
 * limit. The tooltip uses the precision specified in `format`.
 *
 * When the locale has no abbreviation for this value, render `NumberValue`
 * without a tooltip. A null value displays a muted dash.
 *
 * Both forms include the prefix and suffix, as in "12.5K views" and
 * "12,480 views". The tone applies to the displayed number,
 * abbreviated or not. The tooltip uses its own text color.
 */
function CompactNumberValue({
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
  const formattedNumber = value === null ? null : new FormattedNumber(value, format)

  if (formattedNumber === null || !formattedNumber.hasCompactForm()) {
    return (
      <NumberValue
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

  return (
    <CompactNumberWithTooltip
      data-slot="compact-number-value"
      formattedNumber={formattedNumber}
      tone={tone}
      prefix={prefix}
      suffix={suffix}
      {...props}
    />
  )
}

export { CompactNumberValue }
