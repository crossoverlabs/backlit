import type * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { TextTone } from '../../lib/text_tone.ts'
import { cn } from '../../lib/utils.ts'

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
 * `null` draws "—" in the muted colour, so an empty value reads apart from
 * zero. It has no tone.
 */
function DurationValue({
  value,
  format,
  tone,
  className,
  ...props
}: Omit<React.ComponentProps<'span'>, 'children'> & {
  value: Partial<Record<Intl.DurationFormatUnit, number>> | null
  format?: Intl.DurationFormatOptions | undefined
  tone?: string | undefined
}) {
  const empty = value === null
  const textTone = empty ? undefined : new TextTone(tone)
  const variantClasses = getVariantClasses('cn-duration-value', {
    state: empty ? 'empty' : 'filled',
  })

  return (
    <span
      data-slot="duration-value"
      data-tone={textTone?.toAttribute()}
      className={cn(
        'tabular-nums',
        empty && 'text-muted-foreground',
        textTone?.toClassName(),
        className,
        variantClasses
      )}
      {...props}
    >
      {empty ? '—' : new Intl.DurationFormat(undefined, format).format(value)}
    </span>
  )
}

export { DurationValue }
