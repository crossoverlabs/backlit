import * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

const gridSizes = {
  sm: '[--grid-min:10rem]',
  default: '[--grid-min:12rem]',
  lg: '[--grid-min:18rem]',
}

/**
 * Places its children in columns of equal width. The grid makes as many
 * columns as fit, and each column is at least as wide as the size sets:
 *
 * - `sm`: 10rem, for short values, such as the fields of a record.
 * - `default`: 12rem, for form fields and small panels.
 * - `lg`: 18rem, for panels with a chart or a list.
 *
 * When the grid is narrower than one column, the column takes the full
 * width. The grid has no columns setting: the width decides the number of
 * columns, so the same grid works in a page, in an aside and in a dialog.
 *
 * Each child keeps its own height. A theme can change the gap and the sizes
 * through `--grid-min` and the `cn-grid` class.
 */
function Grid({
  className,
  size = 'default',
  ...props
}: React.ComponentProps<'div'> & { size?: keyof typeof gridSizes }) {
  const variantClasses = getVariantClasses('cn-grid', { size })
  const classes = cn(
    'grid grid-cols-[repeat(auto-fit,minmax(min(var(--grid-min),100%),1fr))] items-start gap-4',
    gridSizes[size],
    className,
    variantClasses
  )

  return <div data-slot="grid" data-size={size} className={classes} {...props} />
}

export { Grid }
