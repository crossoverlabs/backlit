import type * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/**
 * A duration with no value. It draws "—" alone in the muted colour, with no
 * prefix, no suffix and no tone, so an empty value reads apart from zero.
 */
function EmptyDurationValue({
  className,
  ...props
}: Omit<React.ComponentProps<'span'>, 'children' | 'prefix'>) {
  return (
    <span
      data-slot="duration-value"
      className={cn(
        'tabular-nums',
        'text-muted-foreground',
        className,
        getVariantClasses('cn-duration-value', { state: 'empty' })
      )}
      {...props}
    >
      —
    </span>
  )
}

export { EmptyDurationValue }
