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

/*
 * The colours of a badge with a tone. The fill is the tone at 10%, and the
 * text is the foreground of the tone. The rule `[data-tone='<name>']` of the
 * theme sets both variables, so a tone that an app adds needs only its CSS
 * rule, and no class for each tone.
 */
const toneClasses =
  'border-transparent bg-(--tone)/10 text-(--tone-foreground) [a]:hover:bg-(--tone)/20'

/**
 * A short label, such as the status of an order.
 *
 * `variant` gives the shape. `tone` gives the meaning of the colour, such as
 * `success` or `danger`. With a tone, the badge writes `data-tone`, and draws
 * the colours of the tone in place of the colours of the variant. A tone with
 * no rule in the CSS draws as `neutral`.
 */
function Badge({
  className,
  variant = 'default',
  tone,
  render,
  ...props
}: useRender.ComponentProps<'span'> &
  VariantProps<typeof badgeVariants> & {
    tone?: string
  }) {
  const variantClasses = getVariantClasses('cn-badge', { variant })
  const colourClasses =
    tone === undefined
      ? badgeVariants({ variant })
      : cn(badgeVariants({ variant: null }), toneClasses)

  return useRender({
    defaultTagName: 'span',
    props: mergeProps<'span'>(
      {
        className: cn(colourClasses, className, variantClasses),
      },
      props
    ),
    render,
    state: {
      slot: 'badge',
      variant,
      tone,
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
