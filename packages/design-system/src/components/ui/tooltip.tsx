import { Tooltip as TooltipPrimitive } from '@base-ui/react/tooltip'

/**
 * A short label for a control, such as "Copy". It opens when the pointer
 * rests on the trigger, or when the trigger gets the keyboard focus. It holds
 * a `TooltipTrigger` and a `TooltipContent`.
 */
function Tooltip(props: TooltipPrimitive.Root.Props) {
  return <TooltipPrimitive.Root data-slot="tooltip" {...props} />
}

export { Tooltip }
