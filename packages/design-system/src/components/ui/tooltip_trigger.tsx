import { Tooltip as TooltipPrimitive } from '@base-ui/react/tooltip'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/** The control that opens the tooltip. */
function TooltipTrigger({ className, ...props }: TooltipPrimitive.Trigger.Props) {
  return (
    <TooltipPrimitive.Trigger
      data-slot="tooltip-trigger"
      className={cn(className, getVariantClasses('cn-tooltip-trigger', {}))}
      {...props}
    />
  )
}

export { TooltipTrigger }
