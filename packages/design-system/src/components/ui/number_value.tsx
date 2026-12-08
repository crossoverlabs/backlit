import type * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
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
 * `null` draws "—" in the muted colour, so an empty value reads apart from
 * zero. It has no tone.
 */
function NumberValue({
  value,
  format,
  tone,
  className,
  ...props
}: Omit<React.ComponentProps<'span'>, 'children'> & {
  value: number | null
  format?: Intl.NumberFormatOptions | undefined
  tone?: string | undefined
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
      {empty ? '—' : new Intl.NumberFormat(undefined, format).format(value)}
    </span>
  )
}

export { NumberValue }
