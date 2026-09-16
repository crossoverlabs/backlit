import * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

function Skeleton({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-skeleton', {})
  const classes = cn('animate-pulse rounded-md bg-muted', className, variantClasses)

  return <div data-slot="skeleton" className={classes} {...props} />
}

export { Skeleton }
