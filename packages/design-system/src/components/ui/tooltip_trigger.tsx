import { Tooltip as TooltipPrimitive } from '@base-ui/react/tooltip'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/** The control that opens the tooltip. */
function TooltipTrigger({ className, ...props }: TooltipPrimitive.Trigger.Props) {
  const variantClasses = getVariantClasses('cn-tooltip-trigger', {})
  const classes: TooltipPrimitive.Trigger.Props['className'] =
    typeof className === 'function'
      ? (state) => cn(className(state), variantClasses)
      : cn(className, variantClasses)

  return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" className={classes} {...props} />
}

export { TooltipTrigger }
