import type * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'
import { Icon } from '../../icons/registry.tsx'

/** A true value: the check icon in the text colour. `label` names it for a screen reader. */
function CheckedMark({
  label,
  className,
  ...props
}: Omit<React.ComponentProps<'span'>, 'children'> & {
  label: string
}) {
  return (
    <span
      data-slot="check-mark"
      data-checked={true}
      role="img"
      aria-label={label}
      className={cn(
        'inline-flex size-4 shrink-0 items-center justify-center [&>svg]:size-3.5',
        'text-foreground',
        className,
        getVariantClasses('cn-check-mark', { state: 'checked' })
      )}
      {...props}
    >
      <Icon name="check" aria-hidden />
    </span>
  )
}

export { CheckedMark }
