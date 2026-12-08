import type * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { joinAffixes } from '../../lib/join_affixes.ts'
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
  className,
  ...props
}: Omit<React.ComponentProps<'span'>, 'children' | 'prefix'> & {
  value: Partial<Record<Intl.DurationFormatUnit, number>> | null
  format?: Intl.DurationFormatOptions | undefined
  tone?: string | undefined
  prefix?: string | undefined
  suffix?: string | undefined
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
      {empty
        ? '—'
        : joinAffixes(new Intl.DurationFormat(undefined, format).format(value), prefix, suffix)}
    </span>
  )
}

export { DurationValue }
