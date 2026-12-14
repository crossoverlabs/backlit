import type * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/**
 * A number with no value. It draws "—" alone in the muted colour, with no
 * prefix, no suffix and no tone, so an empty value reads apart from zero.
 */
function EmptyNumberValue({
  className,
  ...props
}: Omit<React.ComponentProps<'span'>, 'children' | 'prefix'>) {
  return (
    <span
      data-slot="number-value"
      className={cn(
        'tabular-nums',
        'text-muted-foreground',
        className,
        getVariantClasses('cn-number-value', { state: 'empty' })
      )}
      {...props}
    >
      —
    </span>
  )
}

export { EmptyNumberValue }
