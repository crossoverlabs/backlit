import type * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/** The classes of each `lines` value. */
const linesClasses = {
  line: 'block min-w-0 truncate',
  full: 'min-w-0 whitespace-pre-line',
}

/**
 * A text value. `lines` gives how much of the text shows:
 *
 * - `full`, the default, shows the text in full. It wraps, and keeps its
 *   line breaks.
 * - `line` shows the text on one line, with an ellipsis where it is cut.
 *   The full text stays in the DOM.
 *
 * `min-w-0` lets the text shrink in a flex row, such as next to the dot of
 * an indicator, so the ellipsis shows.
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
