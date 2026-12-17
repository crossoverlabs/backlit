import { Tooltip as TooltipPrimitive } from '@base-ui/react/tooltip'

/**
 * Gives the tooltips below it one delay before they open. The default is no
 * delay. When one tooltip is open, the next one opens at once.
 */
function TooltipProvider({ delay = 0, ...props }: TooltipPrimitive.Provider.Props) {
  return <TooltipPrimitive.Provider data-slot="tooltip-provider" delay={delay} {...props} />
}

export { TooltipProvider }
