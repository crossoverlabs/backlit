import type * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/**
 * A text label preceded by an 8px dot in the colour of its tone. The dot stays
 * optically aligned with the start of the first line when the text wraps, and
 * is `aria-hidden` because the text carries the meaning.
 *
 * `tone` gives the meaning of the colour, such as `success` or `danger`. The
 * indicator writes it as `data-tone`, and draws the dot in `--tone`. An
 * indicator with no tone, or with a tone that has no CSS rule, draws as
 * `neutral`.
 */
function Indicator({
  className,
  tone = 'neutral',
  children,
  ...props
}: React.ComponentProps<'span'> & {
  tone?: string | undefined
}) {
  const variantClasses = getVariantClasses('cn-indicator', {})
  const dotVariantClasses = getVariantClasses('cn-indicator-dot', {})

  return (
    <span
      data-slot="indicator"
      data-tone={tone}
      className={cn('inline-flex max-w-full min-w-0 items-start gap-2', className, variantClasses)}
      {...props}
    >
      <span
        data-slot="indicator-dot"
        aria-hidden
        className={cn(
          'mt-[calc((1lh-0.5rem)/2)] size-2 shrink-0 rounded-full bg-(--tone)',
          dotVariantClasses
        )}
      />
      {children}
    </span>
  )
}

export { Indicator }
