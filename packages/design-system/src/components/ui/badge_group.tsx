import type * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/**
 * Several badges of one value, such as the tags of a person. The badges sit
 * in a row 4px apart and wrap to the next line when the row is full.
 */
function BadgeGroup({ className, ...props }: React.ComponentProps<'span'>) {
  const variantClasses = getVariantClasses('cn-badge-group', {})
  const classes = cn('inline-flex max-w-full flex-wrap gap-1', className, variantClasses)

  return <span data-slot="badge-group" className={classes} {...props} />
}

export { BadgeGroup }
