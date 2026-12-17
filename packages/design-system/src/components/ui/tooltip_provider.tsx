import { Tooltip as TooltipPrimitive } from '@base-ui/react/tooltip'

/**
 * Set the opening delay in milliseconds. The default is zero. If one
 * tooltip is already open, the next opens immediately.
 */
function TooltipProvider({
  delay: delayMilliseconds = 0,
  ...props
}: TooltipPrimitive.Provider.Props) {
  return (
    <TooltipPrimitive.Provider data-slot="tooltip-provider" delay={delayMilliseconds} {...props} />
  )
}

export { TooltipProvider }
