import * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/**
 * The count and the actions for the selected rows of a list, after the
 * table of the Shopify admin.
 *
 * The bar takes the place of the header row while rows are selected, so
 * nothing floats over the rows:
 *
 * - In a table, keep the header row as it is and put the bar in the first
 *   `TableHead` after the select-all checkbox. The bar lies over the row from
 *   that column to the end, and the column names under it are hidden, not
 *   removed. So the columns keep their widths, because the names still size
 *   them.
 * - In an `ItemList`, the bar is the header row above the items.
 *
 * Put the count first: a ghost `Button` of the `sm` size that opens a
 * `DropdownMenu` with "Select all N" and "Clear selection". Then put the
 * actions in their order, as outline `Button`s of the `sm` size, so their
 * text is the size of the column names they replace. A menu
 * action is a `DropdownMenu`, and a destructive action is a
 * `destructive-outline` button that asks for a confirmation.
 *
 * The count stands 14px apart from the actions, and the actions 6px apart
 * from each other, so the count reads as the label of the group. The rule
 * finds the count as the first button, because an open menu puts focus
 * guards, which are not buttons, next to its trigger.
 *
 * The bar does not wrap and does not scroll: a scroll box would cut the
 * focus ring of its buttons.
 *
 * In a table the bar is placed from its header cell (see `TableHead`). It
 * starts 6px into the cell, so the text of the ghost count, which has 10px
 * of inner space, lines up with the column text 16px into the cell. It is
 * as wide as its content and shows over the hidden cells after it. It has the
 * padding of a header cell above its content, so its buttons sit on the line
 * of the column names.
 */
function SelectionBar({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-selection-bar', {})
  const classes = cn(
    'flex items-center gap-1.5 font-normal [&>button:first-of-type]:me-2',
    'in-[th]:visible in-[th]:absolute in-[th]:inset-y-0 in-[th]:start-1.5 in-[th]:w-max in-[th]:pt-1.5 in-segments-next:in-[th]:pt-0',
    className,
    variantClasses
  )

  return <div data-slot="selection-bar" role="toolbar" className={classes} {...props} />
}

export { SelectionBar }
