import * as React from 'react'
import { Field as FieldPrimitive } from '@base-ui/react/field'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/**
 * Edits text on more than one line.
 *
 * It draws the control of the primitive as a `textarea`. Base UI has no
 * textarea part, and a bare `textarea` takes no id from the field, so the
 * name of the field would point at nothing. The control takes the id, the
 * state and the validity, the same as the input does.
 *
 * A textarea with no field above it continues to work, because the control
 * accepts a field that is not there.
 */
function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  const variantClasses = getVariantClasses('cn-textarea', {})
  const classes = cn(
    'flex field-sizing-content min-h-16 w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40',
    className,
    variantClasses
  )

  return (
    <FieldPrimitive.Control
      render={<textarea data-slot="textarea" className={classes} {...props} />}
    />
  )
}

export { Textarea }
