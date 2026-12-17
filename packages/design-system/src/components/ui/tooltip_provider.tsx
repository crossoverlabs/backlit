import { Tooltip as TooltipPrimitive } from '@base-ui/react/tooltip'

/**
 * Set the opening delay for descendant tooltips. The default is zero. If one
 * tooltip is already open, the next opens immediately.
 */
function TooltipProvider({ delay = 0, ...props }: TooltipPrimitive.Provider.Props) {
  return <TooltipPrimitive.Provider data-slot="tooltip-provider" delay={delay} {...props} />
}

export { TooltipProvider }
