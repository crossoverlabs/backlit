import type * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/**
 * A small spinning ring that shows work is in progress.
 *
 * It inherits its colour from `currentColor`, so it matches the text around
 * it in the light and the dark mode. It is hidden from assistive technology by
 * default because the surrounding label, such as a `FloatingStatus`, names the
 * state. Pass `role="status"`, `aria-label` and `aria-hidden={false}` to use
 * it on its own.
 */
function Spinner({ className, ...props }: Omit<React.ComponentProps<'span'>, 'children'>) {
  const variantClasses = getVariantClasses('cn-spinner', {})

  return (
    <span
      data-slot="spinner"
      aria-hidden
      className={cn(
        'inline-block size-4 shrink-0 animate-spin rounded-full border-2 border-current/20 border-t-current motion-reduce:animate-[spin_2s_linear_infinite]',
        className,
        variantClasses
      )}
      {...props}
    />
  )
}

export { Spinner }
