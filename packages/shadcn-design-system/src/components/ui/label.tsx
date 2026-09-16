import * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

function Label({ className, ...props }: React.ComponentProps<'label'>) {
  const variantClasses = getVariantClasses('cn-label', {})
  const classes = cn(
    'flex items-center gap-2 text-sm leading-none font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50',
    className,
    variantClasses
  )

  return <label data-slot="label" className={classes} {...props} />
}

export { Label }
