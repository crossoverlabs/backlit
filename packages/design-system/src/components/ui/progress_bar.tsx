import type * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/**
 * A 2px bar fixed to the top of the viewport that shows pending work.
 *
 * When `active` is true, it waits 500ms in CSS before appearing and sweeping
 * across the viewport, so fast loads do not flash. When `active` turns false,
 * it hides at once. Under reduced motion it appears as a steady full-width
 * bar after 500ms with no sweep.
 *
 * It is hidden from assistive technology by default because the surrounding
 * region sets `aria-busy`. Pass `role="progressbar"`, `aria-label` and
 * `aria-hidden={false}` to expose it on its own.
 */
function ProgressBar({
  active,
  className,
  ...props
}: Omit<React.ComponentProps<'div'>, 'children'> & {
  active: boolean
}) {
  const variantClasses = getVariantClasses('cn-progress-bar', {})

  return (
    <div
      data-slot="progress-bar"
      data-active={active}
      aria-hidden
      className={cn(
        'pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5 origin-left scale-x-0 bg-accent opacity-0 transition-opacity duration-0 delay-0 data-active:opacity-100 data-active:delay-500 motion-safe:data-active:duration-150 motion-safe:data-active:animate-progress-bar motion-reduce:data-active:scale-x-100',
        className,
        variantClasses
      )}
      {...props}
    />
  )
}

export { ProgressBar }
