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
 * - In a table, keep the head with the select-all checkbox, and put the bar
 *   in one `TableHead` that spans the other columns.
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
 * focus ring of its buttons. When the actions do not fit, the table grows,
 * and the table scrolls sideways as it does for wide columns.
 */
function SelectionBar({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-selection-bar', {})
  const classes = cn(
    'flex items-center gap-1.5 font-normal [&>button:first-of-type]:me-2',
    className,
    variantClasses
  )

  return <div data-slot="selection-bar" role="toolbar" className={classes} {...props} />
}

export { SelectionBar }
