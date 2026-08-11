/*
 * @backlit/design-system
 *
 * (c) Backlit
 *
 * Banner, in the coss ui idiom. Coss ui ships no banner component, so this one
 * is written in its style: cva variants, data slots, and the theme's tokens.
 */

import { cva, type VariantProps } from 'class-variance-authority'
import type * as React from 'react'
import { cn } from '../../lib/utils.ts'

const bannerVariants = cva(
  'flex w-full items-center justify-center gap-2 border-b px-4 py-1.5 text-sm [&>svg]:h-lh [&>svg]:w-4',
  {
    defaultVariants: {
      variant: 'error',
    },
    variants: {
      variant: {
        error: 'border-destructive/32 bg-destructive/8 text-destructive [&>svg]:text-destructive',
        warning: 'border-warning/32 bg-warning/8 text-warning [&>svg]:text-warning',
      },
    },
  }
)

/**
 * One full-width strip for an app-wide condition, drawn edge to edge at the
 * top of the shell. It announces politely: the condition is ambient, and
 * yanking the screen reader mid-task would overstate it.
 */
export function Banner({
  className,
  variant,
  ...props
}: React.ComponentProps<'div'> & VariantProps<typeof bannerVariants>): React.ReactElement {
  return (
    <div
      aria-live="polite"
      className={cn(bannerVariants({ variant }), className)}
      data-slot="banner"
      role="status"
      {...props}
    />
  )
}

export function BannerTitle({
  className,
  ...props
}: React.ComponentProps<'span'>): React.ReactElement {
  return <span className={cn('font-medium', className)} data-slot="banner-title" {...props} />
}
