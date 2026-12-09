import type * as React from 'react'
import { mergeProps } from '@base-ui/react/merge-props'
import { useRender } from '@base-ui/react/use-render'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/*
 * The badge aligns its text on the baseline and centres its icon. A flex box
 * takes its baseline from the first item that aligns on the baseline, so the
 * text gives the baseline even when an icon comes first. A row that aligns on
 * the baseline, such as the page heading, then puts every badge on one line.
 *
 * The fill is the tone at 10%, and the text is the foreground of the tone. The
 * rule `[data-tone='<name>']` of the theme sets both variables, so a tone that
 * an app adds needs only its CSS rule, and no class for each tone.
 */
const badgeClasses =
  'group/badge inline-flex h-5 w-fit shrink-0 items-baseline justify-center gap-1 overflow-hidden rounded-4xl border border-transparent bg-(--tone)/10 px-2 py-0.5 text-xs font-medium whitespace-nowrap text-(--tone-foreground) transition-[color,background-color,border-color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [a]:hover:bg-(--tone)/20 [&>svg]:pointer-events-none [&>svg]:size-3! [&>svg]:self-center'

/**
 * A short label, such as the status of an order.
 *
 * `tone` gives the meaning of the colour, such as `success` or `danger`. The
 * badge writes it as `data-tone`, and draws the colours of the tone. A badge
 * with no tone draws as `neutral`. A tone with no rule in the CSS draws as
 * `neutral` too.
 */
function Badge({
  className,
  tone = 'neutral',
  render,
  ...props
}: useRender.ComponentProps<'span'> & {
  tone?: string | undefined
}) {
  const variantClasses = getVariantClasses('cn-badge', {})

  return useRender({
    defaultTagName: 'span',
    props: mergeProps<'span'>(
      {
        className: cn(badgeClasses, className, variantClasses),
      },
      props
    ),
    render,
    state: {
      slot: 'badge',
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

export { Badge, BadgeGroup }
