import type * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/** The classes of each `lines` value. */
const linesClasses = {
  line: 'block min-w-0 truncate',
  full: 'min-w-0 whitespace-pre-line',
}

/**
 * Use `lines="full"` to wrap text and preserve line breaks. This is the default.
 * With `lines="line"`, truncate long text with an ellipsis while keeping the
 * full value in the DOM.
 *
 * The `min-w-0` class lets the text shrink in a flex row so the ellipsis appears
 * beside an indicator dot.
 */
function TextValue({
  lines = 'full',
  className,
  ...props
}: React.ComponentProps<'span'> & {
  lines?: 'line' | 'full' | undefined
}) {
  const variantClasses = getVariantClasses('cn-text-value', { lines })

  return (
    <span
      data-slot="text-value"
      className={cn(linesClasses[lines], className, variantClasses)}
      {...props}
    />
  )
}

export { TextValue }
