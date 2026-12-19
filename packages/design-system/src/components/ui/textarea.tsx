import type * as React from 'react'
import { Field as FieldPrimitive } from '@base-ui/react/field'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/*
 * Matches the `Input` surface recipe (8px corners, 1px `--input` border with a
 * darker bottom edge in light mode, `shadow-xs`, 14px text, quiet focus ring,
 * `--destructive` border with no ring when invalid) on a multi-line textarea
 * wired through Base UI's `Field.Control` so it receives the field's id and
 * validation state.
 */
const textareaClasses =
  'block min-h-20 w-full min-w-0 resize-y rounded-md border border-input border-b-[color-mix(in_oklab,var(--input)_80%,var(--foreground))] bg-background px-3 py-2 text-sm text-foreground shadow-xs transition-[color,border-color,box-shadow] outline-none selection:bg-primary selection:text-primary-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none aria-invalid:border-destructive aria-invalid:border-b-destructive aria-invalid:ring-0 aria-invalid:focus-visible:border-destructive aria-invalid:focus-visible:ring-0 dark:border-b-input dark:bg-input/30 dark:shadow-none'

/**
 * A multi-line text input built on Base UI's `Field.Control`, so it takes the
 * id and validation state of its enclosing Base UI `Field`.
 */
function Textarea({
  className,
  id,
  name,
  disabled,
  value,
  defaultValue,
  'aria-describedby': ariaDescribedBy,
  ...props
}: React.ComponentProps<'textarea'>) {
  const variantClasses = getVariantClasses('cn-textarea', {})

  return (
    <FieldPrimitive.Control
      data-slot="textarea"
      {...(id !== undefined && { id })}
      {...(name !== undefined && { name })}
      {...(disabled !== undefined && { disabled })}
      {...(value !== undefined && { value })}
      {...(defaultValue !== undefined && { defaultValue })}
      {...(ariaDescribedBy !== undefined && { 'aria-describedby': ariaDescribedBy })}
      className={cn(textareaClasses, className, variantClasses)}
      render={<textarea {...props} />}
    />
  )
}

export { Textarea }
