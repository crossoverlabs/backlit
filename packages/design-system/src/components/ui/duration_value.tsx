import type * as React from 'react'

import { EmptyDurationValue } from './empty_duration_value.tsx'
import { FilledDurationValue } from './filled_duration_value.tsx'

/**
 * A length of time, in the sans font with tabular figures, as `NumberValue`
 * draws a number. `value` gives the amount of each unit, such as
 * `{ hours: 1, minutes: 30 }`, and `format` goes to `Intl.DurationFormat` in
 * the locale of the browser. With no `format`, the duration shows in the
 * short style: "1 hr, 30 min".
 *
 * `tone` gives the meaning of the colour, as for `NumberValue`: the duration
 * writes it as `data-tone`, and draws in `--tone-foreground`. A `neutral`
 * tone draws as normal text, so the duration writes no `data-tone` for it.
 *
 * `prefix` and `suffix` are free text around the formatted duration, joined
 * with a space in the same colour, the tone too: the suffix "per week" draws
 * "1h 30m per week".
 *
 * `null` draws "—" alone in the muted colour, with no prefix and no suffix,
 * so an empty value reads apart from zero. It has no tone.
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
