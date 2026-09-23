import type * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/**
 * A block of code or structured text, drawn as it is written.
 *
 * It keeps every space and line break, in the mono font, on the muted surface.
 * A long line scrolls inside the block rather than widening the page, and a
 * tall block stops at a height and scrolls, so a large payload does not push
 * the rest of a record off the screen.
 */
function CodeBlock({ className, children, ...props }: React.ComponentProps<'pre'>) {
  const variantClasses = getVariantClasses('cn-code-block', {})
  const classes = cn(
    'max-h-96 w-full overflow-auto rounded-lg border bg-muted/50 px-3 py-2 font-mono text-xs leading-relaxed text-foreground',
    className,
    variantClasses
  )

  return (
    <pre data-slot="code-block" className={classes} {...props}>
      <code>{children}</code>
    </pre>
  )
}

export { CodeBlock }
