import type * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/**
 * Place an 8px dot beside the first line of text. Hide it from screen readers
 * because the text already conveys the meaning.
 *
 * The dot takes its color from `--tone` via `data-tone`. Missing or unrecognized
 * tones use the neutral color.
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
