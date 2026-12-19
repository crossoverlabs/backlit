import type * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/**
 * Show the percentage and a muted count on one line beside the meter. Both are
 * optional, so a missing total can leave just the count.
 */
function MeterText({
  percentage,
  count,
  className,
  ...props
}: Omit<React.ComponentProps<'span'>, 'children'> & {
  percentage?: React.ReactNode
  count?: React.ReactNode
}) {
  const hasPercentage =
    percentage !== undefined &&
    percentage !== null &&
    typeof percentage !== 'boolean' &&
    percentage !== ''
  const hasCount =
    count !== undefined && count !== null && typeof count !== 'boolean' && count !== ''

  return (
    <span
      data-slot="meter-text"
      className={cn(
        'inline-flex items-baseline gap-2 whitespace-nowrap tabular-nums',
        className,
        getVariantClasses('cn-meter-text', {})
      )}
      {...props}
    >
      {hasPercentage && (
        <span data-slot="meter-percentage" className={getVariantClasses('cn-meter-percentage', {})}>
          {percentage}
        </span>
      )}
      {hasCount && (
        <span
          data-slot="meter-count"
          className={cn('text-muted-foreground', getVariantClasses('cn-meter-count', {}))}
        >
          {count}
        </span>
      )}
    </span>
  )
}

export { MeterText }
