import type * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/**
 * A false value: a dash in the muted colour, with the shape of the dash of an
 * indeterminate checkbox. `label` names it for a screen reader.
 */
function UncheckedMark({
  label,
  className,
  ...props
}: Omit<React.ComponentProps<'span'>, 'children'> & {
  label: string
}) {
  return (
    <span
      data-slot="check-mark"
      data-checked={false}
      role="img"
      aria-label={label}
      className={cn(
        'inline-flex size-4 shrink-0 items-center justify-center [&>svg]:size-3.5',
        'text-muted-foreground',
        className,
        getVariantClasses('cn-check-mark', { state: 'unchecked' })
      )}
      {...props}
    >
      <span aria-hidden className="h-0.5 w-2 rounded-full bg-current" />
    </span>
  )
}

export { UncheckedMark }
