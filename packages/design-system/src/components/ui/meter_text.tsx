import type * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/**
 * The text next to a meter, on one line: the percentage in the colour of the
 * text, then the count in the muted colour, such as "42% $4,200 / $10,000".
 * Each part is optional, so a meter with no total can show the count alone.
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
      {percentage !== undefined && (
        <span data-slot="meter-percentage" className={getVariantClasses('cn-meter-percentage', {})}>
          {percentage}
        </span>
      )}
      {count !== undefined && (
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
