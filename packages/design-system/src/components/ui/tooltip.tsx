import { Tooltip as TooltipPrimitive } from '@base-ui/react/tooltip'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/*
 * A small label in the inverted colours: 12px text, 8px from the sides. The
 * popup trims its text box to the cap height and the baseline, so the 5px
 * above the letters and the 5px below them look equal. A browser without
 * `text-box` draws the normal line box. The popup has no arrow.
 *
 * The popup fades and scales in from 0.95 with a CSS transition, from the
 * side of the trigger, and back out in the same way. Base UI writes
 * `data-starting-style` before the open and `data-ending-style` during the
 * close. A transition, unlike keyframes, reverses from where it is when the
 * tooltip closes before it is fully open.
 */
const contentClasses =
  'z-50 w-fit max-w-xs origin-(--transform-origin) rounded-md bg-foreground px-2 py-1.25 text-xs text-background [text-box:trim-both_cap_alphabetic] transition-[opacity,scale] duration-150 ease-[ease-out] data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0'

/**
 * Gives the tooltips below it one delay before they open. The default is no
 * delay. When one tooltip is open, the next one opens at once.
 */
function TooltipProvider({ delay = 0, ...props }: TooltipPrimitive.Provider.Props) {
  return <TooltipPrimitive.Provider data-slot="tooltip-provider" delay={delay} {...props} />
}

/**
 * A short label for a control, such as "Copy". It opens when the pointer
 * rests on the trigger, or when the trigger gets the keyboard focus. It holds
 * a `TooltipTrigger` and a `TooltipContent`.
 */
function Tooltip(props: TooltipPrimitive.Root.Props) {
  return <TooltipPrimitive.Root data-slot="tooltip" {...props} />
}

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

/** The label of the tooltip. It shows on the `side` of the trigger, `top` by default. */
function TooltipContent({
  className,
  side = 'top',
  sideOffset = 4,
  align = 'center',
  alignOffset = 0,
  ...props
}: TooltipPrimitive.Popup.Props &
  Pick<TooltipPrimitive.Positioner.Props, 'align' | 'alignOffset' | 'side' | 'sideOffset'>) {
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
        <TooltipPrimitive.Popup
          data-slot="tooltip-content"
          className={cn(contentClasses, className, getVariantClasses('cn-tooltip-content', {}))}
          {...props}
        />
      </TooltipPrimitive.Positioner>
    </TooltipPrimitive.Portal>
  )
}

export { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger }
