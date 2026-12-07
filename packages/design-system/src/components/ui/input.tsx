import type * as React from 'react'
import { Input as InputPrimitive } from '@base-ui/react/input'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/*
 * Follows the Flux input recipe on Base UI's field control: 40px high, 8px
 * corners (`rounded-md` with `--radius: 0.625rem`), a 1px `--input` border
 * with a darker bottom edge in light mode, `shadow-xs`, 14px text, and a quiet
 * focus ring. An invalid field switches to a `--destructive` border with no
 * ring. Transitions only colour, border and shadow at 150ms.
 */
const inputClasses =
  'h-10 w-full min-w-0 rounded-md border border-input border-b-[color-mix(in_oklab,var(--input)_80%,var(--foreground))] bg-background px-3 py-2 text-sm text-foreground shadow-xs transition-[color,border-color,box-shadow] outline-none selection:bg-primary selection:text-primary-foreground file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none aria-invalid:border-destructive aria-invalid:border-b-destructive aria-invalid:ring-0 aria-invalid:focus-visible:border-destructive aria-invalid:focus-visible:ring-0 dark:border-b-input dark:bg-input/30 dark:shadow-none'

/**
 * A single-line text input built on Base UI's field control, so it integrates
 * with Base UI `Field` labels, descriptions and validation automatically.
 */
function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  const variantClasses = getVariantClasses('cn-input', {})

  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(inputClasses, className, variantClasses)}
      {...props}
    />
  )
}

export { Input }
