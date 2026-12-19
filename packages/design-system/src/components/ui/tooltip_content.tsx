import { Tooltip as TooltipPrimitive } from '@base-ui/react/tooltip'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/*
 * Trim the text box to balance the vertical padding. Use a CSS transition so a
 * tooltip that closes before it finishes opening reverses smoothly. Base UI
 * sets `data-starting-style` and `data-ending-style` to control the fade and
 * scale.
 */
const contentClasses =
  'z-50 w-fit max-w-xs origin-(--transform-origin) rounded-md bg-foreground px-2 py-1.25 text-xs text-background [text-box:trim-both_cap_alphabetic] transition-[opacity,scale] duration-150 ease-[ease-out] data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0'

/** Position the label on the requested side of the trigger. Default to the top. */
function TooltipContent({
  className,
  side = 'top',
  sideOffset = 4,
  align = 'center',
  alignOffset = 0,
  ...props
}: TooltipPrimitive.Popup.Props &
  Pick<TooltipPrimitive.Positioner.Props, 'align' | 'alignOffset' | 'side' | 'sideOffset'>) {
  const variantClasses = getVariantClasses('cn-tooltip-content', {})
  const classes: TooltipPrimitive.Popup.Props['className'] =
    typeof className === 'function'
      ? (state) => cn(contentClasses, className(state), variantClasses)
      : cn(contentClasses, className, variantClasses)

  return (
    <TooltipPrimitive.Portal data-slot="tooltip-portal">
      <TooltipPrimitive.Positioner
        data-slot="tooltip-positioner"
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
        className="isolate z-50"
      >
        <TooltipPrimitive.Popup data-slot="tooltip-content" className={classes} {...props} />
      </TooltipPrimitive.Positioner>
    </TooltipPrimitive.Portal>
  )
}

export { TooltipContent }
