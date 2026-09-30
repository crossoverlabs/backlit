import * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/**
 * The header at the top of a page. It names the page and holds the actions
 * that apply to the whole page.
 *
 * The parts:
 *
 * - `PageHeaderHeading`: the row with the icon, the title and what goes
 *   beside the title, such as a status badge or a due time.
 * - `PageHeaderIcon`: an icon before the title.
 * - `PageHeaderTitle`: the title. It is the only `h1` of the page.
 * - `PageHeaderDescription`: one or two lines below the heading.
 * - `PageHeaderActions`: the buttons of the page, at the end of the heading
 *   row. When the header is narrow, they go below the description.
 *
 * A long title wraps. What goes beside the title stays on its first line:
 * the heading aligns its children on the first line of text, so any
 * component with text lines up with the title, whatever it is. The icon has
 * no text; it is as high as one line of the title and centres itself on it.
 *
 * When the header has an icon, the description starts under the title, not
 * under the icon, so the text has one left edge. When the actions go below
 * the description, they start under the title too.
 *
 * The header is a grid of two columns: the heading and the description in
 * the first, the actions in the second. The actions span the heading row and
 * the description row, so a button taller than the title does not push the
 * description down. The second column is only as wide as
 * the actions, so a header with no actions gives all its width to the title.
 * When the header is narrow, the actions span the row below the description.
 *
 * The header adds no space above or below itself. The content box of the
 * page sets that space.
 */
function PageHeader({ className, ...props }: React.ComponentProps<'header'>) {
  const variantClasses = getVariantClasses('cn-page-header', {})
  const classes = cn(
    '@container/page-header grid grid-cols-[minmax(0,1fr)_auto] items-start gap-y-1',
    className,
    variantClasses
  )

  return <header data-slot="page-header" className={classes} {...props} />
}

function PageHeaderHeading({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-page-header-heading', {})
  const classes = cn('col-start-1 flex min-w-0 items-baseline gap-2.5', className, variantClasses)

  return <div data-slot="page-header-heading" className={classes} {...props} />
}

function PageHeaderIcon({ className, ...props }: React.ComponentProps<'span'>) {
  const variantClasses = getVariantClasses('cn-page-header-icon', {})
  const classes = cn(
    'flex h-7.5 shrink-0 items-center self-start text-muted-foreground [&>svg]:size-5',
    className,
    variantClasses
  )

  return <span data-slot="page-header-icon" aria-hidden className={classes} {...props} />
}

function PageHeaderTitle({ className, ...props }: React.ComponentProps<'h1'>) {
  const variantClasses = getVariantClasses('cn-page-header-title', {})
  const classes = cn(
    'min-w-0 font-heading text-2xl leading-7.5 font-medium tracking-[-0.01em] wrap-anywhere text-foreground',
    className,
    variantClasses
  )

  return <h1 data-slot="page-header-title" className={classes} {...props} />
}

function PageHeaderDescription({ className, ...props }: React.ComponentProps<'p'>) {
  const variantClasses = getVariantClasses('cn-page-header-description', {})
  const classes = cn(
    'col-start-1 max-w-prose text-sm text-muted-foreground [[data-slot=page-header]:has([data-slot=page-header-icon])_&]:ps-7.5',
    className,
    variantClasses
  )

  return <p data-slot="page-header-description" className={classes} {...props} />
}

function PageHeaderActions({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-page-header-actions', {})
  const classes = cn(
    'col-span-full mt-3 flex flex-wrap items-center gap-2 @xl/page-header:col-[2] @xl/page-header:row-[1/span_2] @xl/page-header:ms-6 @xl/page-header:mt-0 @xl/page-header:min-h-7.5 @max-xl/page-header:[[data-slot=page-header]:has([data-slot=page-header-icon])_&]:ps-7.5',
    className,
    variantClasses
  )

  return <div data-slot="page-header-actions" className={classes} {...props} />
}

export {
  PageHeader,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderHeading,
  PageHeaderIcon,
  PageHeaderTitle,
}
