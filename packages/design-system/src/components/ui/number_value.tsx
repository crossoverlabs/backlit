import type * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/**
 * A number, in the sans font with tabular figures, so the figures of a
 * column line up. `format` goes to `Intl.NumberFormat` in the locale of the
 * browser. With no `format`, the number shows up to 3 fraction digits, and a
 * negative number shows the sign of the locale.
 *
 * `null` draws "—" in the muted colour, so an empty value reads apart from
 * zero.
 */
function NumberValue({
  value,
  format,
  className,
  ...props
}: Omit<React.ComponentProps<'span'>, 'children'> & {
  value: number | null
  format?: Intl.NumberFormatOptions | undefined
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
      {empty ? '—' : new Intl.NumberFormat(undefined, format).format(value)}
    </span>
  )
}

export { NumberValue }
