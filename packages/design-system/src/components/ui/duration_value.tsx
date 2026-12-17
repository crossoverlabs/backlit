import type * as React from 'react'

import { EmptyDurationValue } from './empty_duration_value.tsx'
import { FilledDurationValue } from './filled_duration_value.tsx'

/**
 * Format a duration such as `{ hours: 1, minutes: 30 }` with
 * `Intl.DurationFormat` in the browser locale. The default short style produces
 * text such as "1 hr, 30 min". Tabular digits keep columns aligned.
 *
 * A non-neutral tone sets `data-tone` and colors the value, prefix and suffix
 * with `--tone-foreground`. Separate each part with a space. Show a muted dash
 * alone for `null`.
 */
function DurationValue({
  value,
  format,
  tone,
  prefix,
  suffix,
  ...props
}: Omit<React.ComponentProps<'span'>, 'children' | 'prefix'> & {
  value: Partial<Record<Intl.DurationFormatUnit, number>> | null
  format?: Intl.DurationFormatOptions | undefined
  tone?: string | undefined
  prefix?: string | undefined
  suffix?: string | undefined
}) {
  if (value === null) {
    return <EmptyDurationValue data-slot="duration-value" {...props} />
  }

  return (
    <FilledDurationValue
      data-slot="duration-value"
      value={value}
      format={format}
      tone={tone}
      prefix={prefix}
      suffix={suffix}
      {...props}
    />
  )
}

export { DurationValue }
