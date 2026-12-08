import type * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { joinAffixes } from '../../lib/join_affixes.ts'
import { TextTone } from '../../lib/text_tone.ts'
import { cn } from '../../lib/utils.ts'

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
  className,
  ...props
}: Omit<React.ComponentProps<'span'>, 'children' | 'prefix'> & {
  value: number | null
  format?: Intl.NumberFormatOptions | undefined
  tone?: string | undefined
  prefix?: string | undefined
  suffix?: string | undefined
}) {
  const empty = value === null
  const textTone = empty ? undefined : new TextTone(tone)
  const variantClasses = getVariantClasses('cn-number-value', {
    state: empty ? 'empty' : 'filled',
  })

  return (
    <span
      data-slot="number-value"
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
        : joinAffixes(new Intl.NumberFormat(undefined, format).format(value), prefix, suffix)}
    </span>
  )
}

export { NumberValue }
