import { Separator as SeparatorPrimitive } from '@base-ui/react/separator'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

function Separator({ className, orientation = 'horizontal', ...props }: SeparatorPrimitive.Props) {
  const variantClasses = getVariantClasses('cn-separator', { orientation })
  const classes = cn(
    'shrink-0 bg-border data-horizontal:h-px data-horizontal:w-full data-vertical:w-px data-vertical:self-stretch',
    className,
    variantClasses
  )

  return (
    <SeparatorPrimitive
      data-slot="separator"
      orientation={orientation}
      className={classes}
      {...props}
    />
  )
}

export { Separator }
