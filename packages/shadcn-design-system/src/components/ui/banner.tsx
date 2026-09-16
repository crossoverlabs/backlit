import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

const bannerVariants = cva(
  "flex w-full items-center justify-center gap-2 border-b px-4 py-1.5 text-center text-sm [&>svg]:shrink-0 [&>svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        destructive:
          'border-destructive/30 bg-destructive/8 text-foreground [&>svg]:text-destructive',
        warning: 'border-warning/30 bg-warning/8 text-foreground [&>svg]:text-warning',
      },
    },
    defaultVariants: {
      variant: 'destructive',
    },
  }
)

/**
 * One strip for a condition that holds across the whole app, drawn edge to
 * edge at the top of the shell.
 *
 * It carries a condition that has no better place, such as a server that
 * cannot be reached or a lost connection. A failure that has its own surface
 * does not come here: an error response answers where it was asked for, and
 * a form that fails answers at the form.
 *
 * It announces politely. The condition is ambient, and a notice that takes
 * the screen reader away from the task would overstate it. This is the one
 * difference from `Alert`, which interrupts.
 *
 * There is no way to dismiss it. The source that reported a condition clears
 * it when the condition ends, so a person cannot close a strip that is still
 * true. With no condition, draw nothing.
 */
function Banner({
  className,
  variant = 'destructive',
  ...props
}: React.ComponentProps<'div'> & VariantProps<typeof bannerVariants>) {
  const variantClasses = getVariantClasses('cn-banner', { variant })
  const classes = cn(bannerVariants({ variant }), className, variantClasses)

  return <div data-slot="banner" role="status" aria-live="polite" className={classes} {...props} />
}

/**
 * The words of the condition. It is the whole message, so it is short enough
 * to read in one line.
 */
function BannerTitle({ className, ...props }: React.ComponentProps<'span'>) {
  const variantClasses = getVariantClasses('cn-banner-title', {})
  const classes = cn('font-medium', className, variantClasses)

  return <span data-slot="banner-title" className={classes} {...props} />
}

export { Banner, BannerTitle, bannerVariants }
