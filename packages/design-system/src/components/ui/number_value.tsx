import type * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { joinAffixes } from '../../lib/join_affixes.ts'
import { cn } from '../../lib/utils.ts'

/**
 * A number, in the sans font with tabular figures, so the figures of a
 * column line up. `format` goes to `Intl.NumberFormat` in the locale of the
 * browser. With no `format`, the number shows up to 3 fraction digits, and a
 * negative number shows the sign of the locale.
 *
 * `prefix` and `suffix` are free text around the formatted value, joined
 * with a space in the same colour: the suffix "/ month" draws "$49.00 /
 * month".
 *
 * `null` draws "—" alone in the muted colour, with no prefix and no suffix,
 * so an empty value reads apart from zero.
 */
function NumberValue({
  value,
  format,
  prefix,
  suffix,
  className,
  ...props
}: Omit<React.ComponentProps<'span'>, 'children' | 'prefix'> & {
  value: number | null
  format?: Intl.NumberFormatOptions | undefined
  prefix?: string | undefined
  suffix?: string | undefined
}) {
  const empty = value === null
  const variantClasses = getVariantClasses('cn-number-value', {
    state: empty ? 'empty' : 'filled',
  })

  return (
    <span
      data-slot="number-value"
      className={cn('tabular-nums', empty && 'text-muted-foreground', className, variantClasses)}
      {...props}
    >
      {empty
        ? '—'
        : joinAffixes(new Intl.NumberFormat(undefined, format).format(value), prefix, suffix)}
    </span>
  )
}

export { NumberValue }
