import * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'
import { Icon } from '../../icons/registry.tsx'

/**
 * Rows that each describe one object: a person, a ticket, a queue, a pay run.
 * A list is for finding one object and opening it or acting on it. To compare
 * values across rows, use a table.
 *
 * A row has five positions, in this order:
 *
 * - `ItemLeading`: an avatar, an image, an icon or a status dot.
 * - `ItemTitle`: the main line. It is required.
 * - `ItemDescription`: a muted line under the title.
 * - `ItemMeta`: a row of small values under the description, such as badges
 *   and counts.
 * - `ItemTrailing`: a value at the end, aligned to the end. A second child
 *   goes under the first, smaller and muted.
 *
 * `ItemContent` holds the title, the description and the meta. After the
 * trailing position, a row can have `ItemActions` (buttons or a menu) and an
 * `ItemChevron`.
 *
 * A row that opens a page puts an `ItemLink` around its title. The link covers
 * the whole row, so a click anywhere on the row opens the page, and the
 * buttons in the row still work on their own. Give such a row an
 * `ItemChevron`: the chevron tells that the row opens the next level. A row
 * that runs an action, selects or toggles has no chevron.
 *
 * The list has two densities:
 *
 * - `default`: rows of at least 56px with a 32px leading item.
 * - `compact`: rows of at least 36px with a 24px leading item, and no
 *   description and no meta.
 *
 * The positions are columns that all rows share, so a trailing value starts
 * at the same place in every row, and the leading items have one width. A
 * row that leaves a position empty gives that column no space. The space
 * between the columns is a margin on each part, not a gap, so an empty
 * column adds no space either.
 *
 * A line separates the rows. The list draws no surface: put it in a `Card`,
 * and the rows meet the edges of the card surface.
 */
function ItemList({
  className,
  density = 'default',
  ...props
}: React.ComponentProps<'ul'> & { density?: 'default' | 'compact' }) {
  const variantClasses = getVariantClasses('cn-item-list', { density })
  const classes = cn(
    'group/item-list grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto_auto_auto] divide-y divide-border text-sm',
    className,
    variantClasses
  )

  return <ul data-slot="item-list" data-density={density} className={classes} {...props} />
}

function Item({ className, ...props }: React.ComponentProps<'li'>) {
  const variantClasses = getVariantClasses('cn-item', {})
  const classes = cn(
    'relative col-span-full grid min-h-14 min-w-0 grid-cols-subgrid items-center px-4 py-2.5',
    'group-data-[density=compact]/item-list:min-h-9 group-data-[density=compact]/item-list:py-1.5',
    'has-[[data-slot=item-link]]:hover:bg-muted/50 has-[[data-slot=item-link]:focus-visible]:bg-muted/50',
    'data-[state=selected]:bg-[color-mix(in_oklab,var(--card),var(--foreground)_6%)]',
    className,
    variantClasses
  )

  return <li data-slot="item" className={classes} {...props} />
}

/**
 * The header row of a list whose rows can be selected. Put it in the `Card`,
 * before the `CardContent` that holds the list, so it sits on the tray above
 * the rows, as the header row of a table does.
 *
 * It holds the select-all checkbox, then the number of rows ("Showing 6
 * queues"). While rows are selected, a `SelectionBar` takes the place of the
 * number. Each row puts its checkbox first in `ItemLeading`, so the
 * checkboxes of the header and the rows share one edge.
 */
function ItemListHeader({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-item-list-header', {})
  const classes = cn(
    'flex h-9.5 min-w-0 items-center gap-3 px-4 text-sm text-muted-foreground',
    className,
    variantClasses
  )

  return <div data-slot="item-list-header" className={classes} {...props} />
}

function ItemLeading({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-item-leading', {})
  const classes = cn(
    'col-start-1 me-3 flex shrink-0 items-center justify-center gap-3 text-muted-foreground group-data-[density=compact]/item-list:me-2.5 [&>svg]:size-4',
    '[&>[data-slot=avatar]]:size-8 group-data-[density=compact]/item-list:[&>[data-slot=avatar]]:size-6',
    className,
    variantClasses
  )

  return <div data-slot="item-leading" className={classes} {...props} />
}

function ItemContent({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-item-content', {})
  const classes = cn('col-start-2 flex min-w-0 flex-col gap-px', className, variantClasses)

  return <div data-slot="item-content" className={classes} {...props} />
}

function ItemTitle({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-item-title', {})
  const classes = cn('min-w-0 truncate font-medium text-foreground', className, variantClasses)

  return <div data-slot="item-title" className={classes} {...props} />
}

function ItemDescription({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-item-description', {})
  const classes = cn(
    'min-w-0 truncate text-[13px] leading-[18px] text-muted-foreground group-data-[density=compact]/item-list:hidden',
    className,
    variantClasses
  )

  return <div data-slot="item-description" className={classes} {...props} />
}

function ItemMeta({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-item-meta', {})
  const classes = cn(
    'mt-1 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground group-data-[density=compact]/item-list:hidden',
    className,
    variantClasses
  )

  return <div data-slot="item-meta" className={classes} {...props} />
}

function ItemTrailing({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-item-trailing', {})
  const classes = cn(
    'col-start-3 ms-3 flex shrink-0 flex-col items-end gap-px text-end font-medium text-foreground tabular-nums',
    '[&>*+*]:text-xs [&>*+*]:font-normal [&>*+*]:text-muted-foreground',
    className,
    variantClasses
  )

  return <div data-slot="item-trailing" className={classes} {...props} />
}

function ItemActions({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-item-actions', {})
  const classes = cn(
    'relative z-10 col-start-4 ms-3 flex shrink-0 items-center gap-1.5',
    className,
    variantClasses
  )

  return <div data-slot="item-actions" className={classes} {...props} />
}

/*
 * The link covers the row through a layer that fills the row, so the row is
 * one target, and the actions sit above that layer.
 */
function ItemLink({ className, ...props }: React.ComponentProps<'a'>) {
  const variantClasses = getVariantClasses('cn-item-link', {})
  const classes = cn(
    'outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset',
    className,
    variantClasses
  )

  return <a data-slot="item-link" className={classes} {...props} />
}

function ItemChevron({ className, ...props }: React.ComponentProps<'span'>) {
  const variantClasses = getVariantClasses('cn-item-chevron', {})
  const classes = cn(
    'col-start-5 ms-2 flex shrink-0 text-muted-foreground/70 [&>svg]:size-4',
    className,
    variantClasses
  )

  return (
    <span data-slot="item-chevron" aria-hidden className={classes} {...props}>
      <Icon name="caret-right" />
    </span>
  )
}

export {
  Item,
  ItemActions,
  ItemChevron,
  ItemContent,
  ItemDescription,
  ItemLeading,
  ItemLink,
  ItemList,
  ItemListHeader,
  ItemMeta,
  ItemTitle,
  ItemTrailing,
}
