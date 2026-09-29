import * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

function Card({
  className,
  size = 'default',
  ...props
}: React.ComponentProps<'div'> & { size?: 'default' | 'sm' }) {
  const variantClasses = getVariantClasses('cn-card', { size })
  const classes = cn(
    'group/card flex flex-col overflow-hidden rounded-2xl bg-muted p-1.5 text-sm text-card-foreground ring-1 ring-foreground/10 *:[img:first-child]:rounded-t-[calc(var(--radius-2xl)-6px)] *:[img:last-child]:rounded-b-[calc(var(--radius-2xl)-6px)]',
    className,
    variantClasses
  )

  return <div data-slot="card" data-size={size} className={classes} {...props} />
}

function CardHeader({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-card-header', {})
  const classes = cn(
    'group/card-header @container/card-header grid auto-rows-min items-start px-3.5 py-3 group-data-[size=sm]/card:px-2.5 group-data-[size=sm]/card:py-2 has-data-[slot=card-action]:grid-cols-[1fr_auto] has-data-[slot=card-description]:grid-rows-[auto_auto] [.border-b]:pb-4 group-data-[size=sm]/card:[.border-b]:pb-3',
    className,
    variantClasses
  )

  return <div data-slot="card-header" className={classes} {...props} />
}

function CardTitle({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-card-title', {})
  const classes = cn(
    'mb-0.5 font-heading text-sm leading-snug font-medium',
    className,
    variantClasses
  )

  return <div data-slot="card-title" className={classes} {...props} />
}

function CardDescription({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-card-description', {})
  const classes = cn('text-xs text-muted-foreground', className, variantClasses)

  return <div data-slot="card-description" className={classes} {...props} />
}

function CardAction({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-card-action', {})
  const classes = cn(
    'col-start-2 row-span-2 row-start-1 self-start justify-self-end',
    className,
    variantClasses
  )

  return <div data-slot="card-action" className={classes} {...props} />
}

/*
 * The content of a card is a white surface on the tray of the card. When a
 * table is the only thing in it, these rules fit the table to the card. They
 * read only the parts of the page through CSS, so the card does not know what
 * it holds.
 *
 * - The content drops its padding, so the table meets the edge of the
 *   surface. The tray of the table drops the dark line of its well, because
 *   the tray of the card is the tray now.
 * - A card with no header has nothing on its tray above the table. The content
 *   drops its surface, and the tray of the table joins the tray of the card:
 *   the header row and the pagination sit on the card tray, and the rows are
 *   the white surface.
 * - A card with a header keeps the white surface. The table drops its own tray
 *   and its outer edges and corners, and a rule separates the pagination from
 *   the rows.
 *
 * The side padding of the pagination matches the side padding of a cell, so
 * its text lines up with the columns.
 *
 * When a widget is the only thing in the content, the padding is 16px at the
 * sides and 14px at the top and bottom, so a row of metric cards stays low.
 *
 * When an item list is the only thing in the content, the content drops its
 * padding, so the rows and their lines meet the edges of the surface.
 *
 * A segmented control followed by a table draws one box of its own. When
 * that pair is the only thing in the content, the content drops its padding
 * and the box drops its edge and its corners, so the surface of the card is
 * the box. The pair looks the same as anywhere else.
 */
function CardContent({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-card-content', {})
  const classes = cn(
    'overflow-hidden rounded-[calc(var(--radius-2xl)-6px)] bg-card px-6 py-4 shadow-surface group-data-[size=sm]/card:px-4 group-data-[size=sm]/card:py-3',
    '[&:has(>[data-slot=segmented-control]:first-child+:is([data-slot=table-frame],[data-slot=table-container]):last-child)]:p-0 [&:has(>[data-slot=segmented-control]:first-child+:is([data-slot=table-frame],[data-slot=table-container]):last-child)]:[&>*]:rounded-none! [&:has(>[data-slot=segmented-control]:first-child+:is([data-slot=table-frame],[data-slot=table-container]):last-child)]:[&>*]:border-x-0! [&:has(>[data-slot=segmented-control]:first-child+:is([data-slot=table-frame],[data-slot=table-container]):last-child)]:[&>:last-child]:border-b-0! [&:has(>[data-slot=segmented-control]:first-child+:is([data-slot=table-frame],[data-slot=table-container]):last-child)]:[&>[data-slot=segmented-control]]:border-t-0!',
    '[&:has(>[data-slot=widget]:only-child)]:px-4 [&:has(>[data-slot=widget]:only-child)]:py-3.5',
    '[&:has(>[data-slot=item-list]:only-child)]:p-0',
    '[&:has(>:is([data-slot=table-container],[data-slot=table-frame]):only-child)]:p-0 [&:has(>:is([data-slot=table-container],[data-slot=table-frame]):only-child)]:[&_[data-slot=table-container]]:shadow-none! [&:has(>:is([data-slot=table-container],[data-slot=table-frame]):only-child)]:[&>[data-slot=table-frame]]:shadow-none!',
    '[[data-slot=card]:not(:has(>[data-slot=card-header]))>&:has(>:is([data-slot=table-container],[data-slot=table-frame]):only-child)]:overflow-visible [[data-slot=card]:not(:has(>[data-slot=card-header]))>&:has(>:is([data-slot=table-container],[data-slot=table-frame]):only-child)]:rounded-none [[data-slot=card]:not(:has(>[data-slot=card-header]))>&:has(>:is([data-slot=table-container],[data-slot=table-frame]):only-child)]:bg-transparent [[data-slot=card]:not(:has(>[data-slot=card-header]))>&:has(>:is([data-slot=table-container],[data-slot=table-frame]):only-child)]:shadow-none',
    '[[data-slot=card]:not(:has(>[data-slot=card-header]))>&:has(>:is([data-slot=table-container],[data-slot=table-frame]):only-child)]:[&_[data-slot=table-container]]:bg-transparent [[data-slot=card]:not(:has(>[data-slot=card-header]))>&:has(>:is([data-slot=table-container],[data-slot=table-frame]):only-child)]:[&_[data-slot=table-container]]:p-0 [[data-slot=card]:not(:has(>[data-slot=card-header]))>&:has(>:is([data-slot=table-container],[data-slot=table-frame]):only-child)]:[&>[data-slot=table-frame]]:bg-transparent [[data-slot=card]:not(:has(>[data-slot=card-header]))>&:has(>:is([data-slot=table-container],[data-slot=table-frame]):only-child)]:[&>[data-slot=table-frame]>:not([data-slot=table-container])]:px-4',
    '[[data-slot=card]:has(>[data-slot=card-header])>&:has(>:is([data-slot=table-container],[data-slot=table-frame]):only-child)]:[&_[data-slot=table-container]]:rounded-none [[data-slot=card]:has(>[data-slot=card-header])>&:has(>:is([data-slot=table-container],[data-slot=table-frame]):only-child)]:[&_[data-slot=table-container]]:bg-transparent [[data-slot=card]:has(>[data-slot=card-header])>&:has(>:is([data-slot=table-container],[data-slot=table-frame]):only-child)]:[&_[data-slot=table-container]]:p-0 [[data-slot=card]:has(>[data-slot=card-header])>&:has(>:is([data-slot=table-container],[data-slot=table-frame]):only-child)]:[&>[data-slot=table-frame]]:rounded-none [[data-slot=card]:has(>[data-slot=card-header])>&:has(>:is([data-slot=table-container],[data-slot=table-frame]):only-child)]:[&>[data-slot=table-frame]]:bg-transparent',
    '[[data-slot=card]:has(>[data-slot=card-header])>&:has(>:is([data-slot=table-container],[data-slot=table-frame]):only-child)]:[&_tbody]:filter-none [[data-slot=card]:has(>[data-slot=card-header])>&:has(>:is([data-slot=table-container],[data-slot=table-frame]):only-child)]:[&_tbody>tr:last-child>td]:border-b-0 [[data-slot=card]:has(>[data-slot=card-header])>&:has(>:is([data-slot=table-container],[data-slot=table-frame]):only-child)]:[&_td]:rounded-none! [[data-slot=card]:has(>[data-slot=card-header])>&:has(>:is([data-slot=table-container],[data-slot=table-frame]):only-child)]:[&_td]:border-x-0',
    '[[data-slot=card]:has(>[data-slot=card-header])>&:has(>:is([data-slot=table-container],[data-slot=table-frame]):only-child)]:[&>[data-slot=table-frame]>:not([data-slot=table-container])]:border-t [[data-slot=card]:has(>[data-slot=card-header])>&:has(>:is([data-slot=table-container],[data-slot=table-frame]):only-child)]:[&>[data-slot=table-frame]>:not([data-slot=table-container])]:px-4 [[data-slot=card]:has(>[data-slot=card-header])>&:has(>:is([data-slot=table-container],[data-slot=table-frame]):only-child)]:[&>[data-slot=table-frame]>:not([data-slot=table-container])]:py-3',
    className,
    variantClasses
  )

  return <div data-slot="card-content" className={classes} {...props} />
}

function CardFooter({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-card-footer', {})
  const classes = cn(
    'flex items-center px-3.5 py-3 group-data-[size=sm]/card:px-2.5 group-data-[size=sm]/card:py-2',
    className,
    variantClasses
  )

  return <div data-slot="card-footer" className={classes} {...props} />
}

export { Card, CardHeader, CardFooter, CardTitle, CardAction, CardDescription, CardContent }
