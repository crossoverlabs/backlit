import type * as React from 'react'
import { mergeProps } from '@base-ui/react/merge-props'
import { useRender } from '@base-ui/react/use-render'
import { cva, type VariantProps } from 'class-variance-authority'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/*
 * The badge aligns its text on the baseline and centres its icon. A flex box
 * takes its baseline from the first item that aligns on the baseline, so the
 * text gives the baseline even when an icon comes first. A row that aligns on
 * the baseline, such as the page heading, then puts every badge on one line.
 */
const badgeVariants = cva(
  'group/badge inline-flex h-5 w-fit shrink-0 items-baseline justify-center gap-1 overflow-hidden rounded-4xl border border-transparent px-2 py-0.5 text-xs font-medium whitespace-nowrap transition-[color,background-color,border-color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&>svg]:pointer-events-none [&>svg]:size-3! [&>svg]:self-center',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground [a]:hover:bg-primary/80',
        secondary: 'border-border bg-secondary text-secondary-foreground [a]:hover:bg-secondary/80',
        destructive:
          'border-destructive/15 bg-destructive/10 text-destructive-foreground focus-visible:ring-destructive/20 dark:border-destructive/25 dark:bg-destructive/15 dark:text-destructive dark:focus-visible:ring-destructive/40 [a]:hover:bg-destructive/20',
        success:
          'border-success/15 bg-success/10 text-success-foreground focus-visible:ring-success/20 dark:border-success/25 dark:bg-success/15 dark:text-success dark:focus-visible:ring-success/40 [a]:hover:bg-success/20',
        warning:
          'border-warning/15 bg-warning/10 text-warning-foreground focus-visible:ring-warning/20 dark:border-warning/25 dark:bg-warning/15 dark:text-warning dark:focus-visible:ring-warning/40 [a]:hover:bg-warning/20',
        info: 'border-info/15 bg-info/10 text-info-foreground focus-visible:ring-info/20 dark:border-info/25 dark:bg-info/15 dark:text-info dark:focus-visible:ring-info/40 [a]:hover:bg-info/20',
        outline: 'border-border text-foreground [a]:hover:bg-muted [a]:hover:text-muted-foreground',
        ghost: 'hover:bg-muted hover:text-muted-foreground dark:hover:bg-muted/50',
        link: 'text-primary underline-offset-4 hover:underline',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
)

function Badge({
  className,
  variant = 'default',
  render,
  ...props
}: useRender.ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  const variantClasses = getVariantClasses('cn-badge', { variant })
  return useRender({
    defaultTagName: 'span',
    props: mergeProps<'span'>(
      {
        className: cn(badgeVariants({ variant }), className, variantClasses),
      },
      props
    ),
    render,
    state: {
      slot: 'badge',
      variant,
    },
  })
}

/**
 * Several badges of one value, such as the tags of a person. The badges sit
 * in a row 4px apart and wrap to the next line when the row is full.
 */
function BadgeGroup({ className, ...props }: React.ComponentProps<'span'>) {
  const variantClasses = getVariantClasses('cn-badge-group', {})
  const classes = cn('inline-flex max-w-full flex-wrap gap-1', className, variantClasses)

  return <span data-slot="badge-group" className={classes} {...props} />
}

export { Badge, BadgeGroup, badgeVariants }
