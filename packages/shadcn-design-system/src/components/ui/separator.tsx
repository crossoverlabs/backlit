import { Separator as SeparatorPrimitive } from '@base-ui/react/separator'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/**
 * A line between two groups of content.
 *
 * The `dot` variant is a small round mark between two values on one line,
 * such as "Email · Opened 3 times". It is centred on the line and has the
 * muted text colour. When the line wraps, a dot can stay at the end of the
 * first line.
 */
function Separator({
  className,
  orientation = 'horizontal',
  variant = 'line',
  ...props
}: SeparatorPrimitive.Props & { variant?: 'line' | 'dot' }) {
  const variantClasses = getVariantClasses('cn-separator', { orientation, variant })
  const classes = cn(
    'shrink-0',
    variant === 'line' &&
      'bg-border data-horizontal:h-px data-horizontal:w-full data-vertical:w-px data-vertical:self-stretch',
    variant === 'dot' && 'size-1 self-center rounded-full bg-muted-foreground/60',
    className,
    variantClasses
  )

  return (
    <SeparatorPrimitive
      data-slot="separator"
      data-variant={variant}
      orientation={orientation}
      className={classes}
      {...props}
    />
  )
}

export { Separator }
