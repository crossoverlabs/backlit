import * as React from 'react'
import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'
import { Icon } from '../../icons/registry.tsx'

type TableSortDirection = 'asc' | 'desc'

const ariaSortByDirection = {
  asc: 'ascending',
  desc: 'descending',
} as const

function Table({
  className,
  bordered = false,
  striped = false,
  ...props
}: React.ComponentProps<'table'> & {
  bordered?: boolean
  striped?: boolean
}) {
  const containerClasses = getVariantClasses('cn-table-container', {
    bordered: bordered ? 'columns' : null,
    striped: striped ? 'alternate' : null,
  })
  const variantClasses = getVariantClasses('cn-table', {
    bordered: bordered ? 'columns' : null,
    striped: striped ? 'alternate' : null,
  })

  /* The table draws its own tray: a grey surface with the header row on it.
     The cells of the body are the white surface, so the body cells carry the
     fill, the borders and the round corners. A table row cannot have a border
     or a corner, which is why the cells carry them and the borders are
     separate.

     The header row starts at the top edge of the tray: the container has no
     padding above it, and the header cells are 6px taller in its place. So a
     vertical line on a header cell, such as the edge of a sticky column, runs
     to the top edge.

     A wide table scrolls inside the tray, not with it. The container draws
     the tray and its padding, and a box inside it scrolls. So the tray shows
     on all sides at each scroll position, and the rows are cut at the inner
     edge of the tray. The padding under the rows is in the scroll box, so the
     box does not cut the shadow of the rows.

     A sticky cell takes one layer (`z-1`) above its row, because positioned
     content in the cells that scroll under it, such as a category bar, paints
     above a cell without a layer. The container isolates the layers, so that
     layer is local to the table and never puts a cell above the page, such as
     above the shell header while the page scrolls.

     In a table frame, the frame draws the tray, so the container keeps only
     its padding.

     In the dark mode the tray is a well: a black line along its top edge makes
     it read as lower than the page.

     Under a segmented control, the table is the rest of one box with it: the
     header row stays on the grey, and the rows run to the edges of the box
     with square corners (see `TableFrame`). Blocks stack 16px apart, so the
     table moves up by that gap to meet the segments. */
  return (
    <div
      data-slot="table-container"
      className={cn(
        'relative isolate w-full min-w-0 rounded-2xl bg-muted px-1.5 pt-1.5 in-data-[slot=table-frame]:rounded-none in-data-[slot=table-frame]:bg-transparent has-[thead]:pt-0 dark:shadow-[inset_0_1px_0_0_rgb(0_0_0)] dark:in-data-[slot=table-frame]:shadow-none',
        'segments-next:-mt-4 segments-next:rounded-t-none segments-next:rounded-b-xl segments-next:border segments-next:border-t-0 segments-next:p-0 dark:segments-next:shadow-none in-segments-next:p-0',
        containerClasses
      )}
    >
      <div data-slot="table-scroll" className="overflow-x-auto pb-1.5 in-segments-next:pb-0">
        <table
          data-slot="table"
          data-bordered={bordered || undefined}
          data-striped={striped || undefined}
          className={cn(
            'w-full caption-bottom border-separate border-spacing-0 text-sm [&>tbody]:drop-shadow-[0_1px_1.5px_rgb(0_0_0/0.06)] in-segments-next:[&>tbody]:filter-none',
            bordered &&
              '[&_td:not(:last-child)]:border-r [&_th:not(:last-child)]:border-r [&_th:not(:last-child)]:border-border',
            striped &&
              '[&_tbody_tr:nth-child(even)>td]:[--table-cell-bg:color-mix(in_oklab,var(--card),var(--muted))]',
            className,
            variantClasses
          )}
          {...props}
        />
      </div>
    </div>
  )
}

/**
 * The tray of a table and the parts that belong with it, such as the
 * pagination under the rows. The frame draws the tray, so these parts sit on
 * the same grey surface as the header row. A part other than the table loses
 * its own top rule, because the edge of the rows already separates it. Its
 * side padding is the padding of the tray and of a cell together, so its text
 * lines up with the text of the columns.
 *
 * Directly after a segmented control, the frame is the rest of one box with
 * it: it moves up by the 16px gap between blocks, drops its top corners,
 * draws the edge of the box, and a line separates the rows from the parts
 * under them.
 */
function TableFrame({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-table-frame', {})
  const classes = cn(
    'flex flex-col rounded-2xl bg-muted dark:shadow-[inset_0_1px_0_0_rgb(0_0_0)] [&>:not([data-slot=table-container])]:border-t-0 [&>:not([data-slot=table-container])]:px-5.5 [&>:not([data-slot=table-container])]:pt-1.5 [&>:not([data-slot=table-container])]:pb-3',
    'segments-next:-mt-4 segments-next:overflow-hidden segments-next:rounded-t-none segments-next:rounded-b-xl segments-next:border segments-next:border-t-0 dark:segments-next:shadow-none segments-next:[&>:not([data-slot=table-container])]:border-t! segments-next:[&>:not([data-slot=table-container])]:px-4! segments-next:[&>:not([data-slot=table-container])]:py-3!',
    className,
    variantClasses
  )

  return <div data-slot="table-frame" className={classes} {...props} />
}

function TableHeader({ className, ...props }: React.ComponentProps<'thead'>) {
  const variantClasses = getVariantClasses('cn-table-header', {})
  const classes = cn(className, variantClasses)

  return <thead data-slot="table-header" className={classes} {...props} />
}

function TableBody({ className, ...props }: React.ComponentProps<'tbody'>) {
  const variantClasses = getVariantClasses('cn-table-body', {})
  const classes = cn(className, variantClasses)

  return <tbody data-slot="table-body" className={classes} {...props} />
}

/* The footer sits on the tray under the body, like the header above it. */
function TableFooter({ className, ...props }: React.ComponentProps<'tfoot'>) {
  const variantClasses = getVariantClasses('cn-table-footer', {})
  const classes = cn('font-medium', className, variantClasses)

  return <tfoot data-slot="table-footer" className={classes} {...props} />
}

/* The cells carry the fill of a row, so the row gives its hover, open and
   selected states to its cells through the `table-row` group.

   While a header row holds a `SelectionBar`, the column names stay in their
   cells, hidden, so the columns keep their widths (see `TableHead`). */
function TableRow({ className, ...props }: React.ComponentProps<'tr'>) {
  const variantClasses = getVariantClasses('cn-table-row', {})
  const classes = cn('group/table-row', className, variantClasses)

  return <tr data-slot="table-row" className={classes} {...props} />
}

function TableHead({
  className,
  sticky,
  stickyOffset = 0,
  style,
  sortable = false,
  sortDirection,
  onSort,
  children,
  ...props
}: React.ComponentProps<'th'> & {
  sticky?: boolean | 'left' | 'right'
  stickyOffset?: number
  sortable?: boolean
  sortDirection?: TableSortDirection | false
  onSort?: () => void
}) {
  const stickySide = sticky === true ? 'left' : sticky === false ? undefined : sticky
  const direction = sortable && sortDirection ? sortDirection : undefined
  const ariaSort = !sortable ? undefined : direction ? ariaSortByDirection[direction] : 'none'

  const variantClasses = getVariantClasses('cn-table-head', {
    sticky: stickySide ?? null,
    sort: sortable ? (direction ?? 'none') : null,
  })
  /* The cell starts at the top edge of the tray and takes the 6px of the tray
     padding above its text (see `Table`). Under a segmented control the tray
     has no padding, so the cell keeps its 38px.

     A sticky cell has a fill, and the cells in the corners of the tray start
     6px in from its side edge. So the corner of such a cell follows the round
     corner of the tray: the radius is 6px less across and the same down.

     While the row holds a `SelectionBar`, every cell but the one with the
     select-all checkbox is hidden, and the cell that holds the bar is the
     place the bar is measured from. The bar shows over the hidden cells. */
  const classes = cn(
    'h-11 px-4 pt-1.5 text-left align-middle font-medium whitespace-nowrap text-foreground in-segments-next:h-9.5 in-segments-next:pt-0 [&:has([role=checkbox])]:pr-0',
    'not-data-sticky:has-[>[data-slot=selection-bar]]:relative [tr:has(>th>[data-slot=selection-bar])>&:not(:has([role=checkbox]))]:invisible',
    'first:rounded-tl-[calc(var(--radius-2xl)-6px)_var(--radius-2xl)] last:rounded-tr-[calc(var(--radius-2xl)-6px)_var(--radius-2xl)] in-segments-next:rounded-none',
    stickySide === 'left' && 'sticky z-1 bg-muted shadow-[1px_0_0_0_var(--border)]',
    stickySide === 'right' && 'sticky z-1 bg-muted shadow-[-1px_0_0_0_var(--border)]',
    className,
    variantClasses
  )

  return (
    <th
      data-slot="table-head"
      data-sticky={stickySide}
      data-sort={sortable ? (direction ?? 'none') : undefined}
      aria-sort={ariaSort}
      className={classes}
      style={{
        ...style,
        ...(stickySide === 'left'
          ? { left: stickyOffset }
          : stickySide === 'right'
            ? { right: stickyOffset }
            : undefined),
      }}
      {...props}
    >
      {sortable ? (
        <TableSortButton direction={direction} onClick={onSort}>
          {children}
        </TableSortButton>
      ) : (
        children
      )}
    </th>
  )
}

function TableSortButton({
  className,
  direction,
  children,
  ...props
}: React.ComponentProps<'button'> & {
  direction?: TableSortDirection | undefined
}) {
  const variantClasses = getVariantClasses('cn-table-sort-button', {
    sort: direction ?? 'none',
  })
  const classes = cn(
    'group/table-sort inline-flex cursor-pointer items-center gap-1 rounded-sm font-medium outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background',
    className,
    variantClasses
  )

  const sortIcon =
    direction === 'asc' ? 'sort-ascending' : direction === 'desc' ? 'sort-descending' : 'sort'

  return (
    <button
      type="button"
      data-slot="table-sort-button"
      data-sort={direction ?? 'none'}
      className={classes}
      {...props}
    >
      {children}
      <Icon
        name={sortIcon}
        aria-hidden
        className={cn(
          'size-3.5 shrink-0 opacity-50 transition-opacity group-hover/table-sort:opacity-100',
          direction && 'opacity-100'
        )}
      />
    </button>
  )
}

function TableCell({
  className,
  sticky,
  stickyOffset = 0,
  style,
  ...props
}: React.ComponentProps<'td'> & {
  sticky?: boolean | 'left' | 'right'
  stickyOffset?: number
}) {
  const stickySide = sticky === true ? 'left' : sticky === false ? undefined : sticky

  const variantClasses = getVariantClasses('cn-table-cell', {
    sticky: stickySide ?? null,
  })
  /* A body cell is part of the white surface. It draws the line above it, the
     outer edge when it is the first or the last cell of its row, the bottom
     edge in the last row, and the round corner in a corner of the body. A
     footer cell sits on the tray and draws none of these.

     The fill is the `--table-cell-bg` variable, so a state changes one value.
     A column can end at a part of a pixel, and then a thin line of the tray
     shows between two cells. Each cell but the last casts a 1px shadow in its
     own fill to the right, which covers that line. */
  const classes = cn(
    'px-4 py-3 align-middle whitespace-nowrap transition-colors [&:has([role=checkbox])]:pr-0',
    'in-[tbody]:border-t in-[tbody]:border-border in-[tbody]:bg-(--table-cell-bg) in-[tbody]:[--table-cell-bg:var(--card)] in-[tbody]:not-last:not-data-sticky:shadow-[1px_0_0_0_var(--table-cell-bg)] in-[tbody]:first:border-l in-[tbody]:last:border-r [tbody>tr:last-child>&]:border-b',
    '[tbody>tr:first-child>&]:first:rounded-tl-[calc(var(--radius-2xl)-6px)] [tbody>tr:first-child>&]:last:rounded-tr-[calc(var(--radius-2xl)-6px)] [tbody>tr:last-child>&]:first:rounded-bl-[calc(var(--radius-2xl)-6px)] [tbody>tr:last-child>&]:last:rounded-br-[calc(var(--radius-2xl)-6px)]',
    /* Under a segmented control the rows run to the edges of the box, so the
       cells drop their side edges, their corners and the line under the last
       row; the box draws those. */
    'in-segments-next:rounded-none! in-segments-next:border-x-0! in-segments-next:[tbody>tr:last-child>&]:border-b-0!',
    'in-[tbody]:group-hover/table-row:[--table-cell-bg:color-mix(in_oklab,var(--card),var(--muted))] in-[tbody]:group-has-aria-expanded/table-row:[--table-cell-bg:color-mix(in_oklab,var(--card),var(--muted))] in-[tbody]:group-data-[state=selected]/table-row:[--table-cell-bg:color-mix(in_oklab,var(--card),var(--foreground)_6%)]',
    stickySide === 'left' && 'sticky z-1 bg-card shadow-[1px_0_0_0_var(--border)]',
    stickySide === 'right' && 'sticky z-1 bg-card shadow-[-1px_0_0_0_var(--border)]',
    className,
    variantClasses
  )

  return (
    <td
      data-slot="table-cell"
      data-sticky={stickySide}
      className={classes}
      style={{
        ...style,
        ...(stickySide === 'left'
          ? { left: stickyOffset }
          : stickySide === 'right'
            ? { right: stickyOffset }
            : undefined),
      }}
      {...props}
    />
  )
}

function TableCaption({ className, ...props }: React.ComponentProps<'caption'>) {
  const variantClasses = getVariantClasses('cn-table-caption', {})
  const classes = cn('mt-4 text-sm text-muted-foreground', className, variantClasses)

  return <caption data-slot="table-caption" className={classes} {...props} />
}

export {
  Table,
  TableFrame,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
  TableSortButton,
}
