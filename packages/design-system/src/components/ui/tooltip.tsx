import { Tooltip as TooltipPrimitive } from '@base-ui/react/tooltip'

/**
 * Show a short label such as "Copy" when the trigger receives keyboard focus or
 * the pointer hovers over it. Pair `TooltipTrigger` with `TooltipContent`.
 */
function Tooltip(props: TooltipPrimitive.Root.Props) {
  return <TooltipPrimitive.Root data-slot="tooltip" {...props} />
}

export { Tooltip }
