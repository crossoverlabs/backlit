import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { Separator } from './separator.tsx'
import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/**
 * Joins buttons into one frame. The inner corners go square, and two outline
 * buttons share one border between them, so the group reads as one control.
 * A focused button rises above its neighbours, so its ring is not cut.
 *
 * A split button is a group of the default button and a chevron button that
 * opens a `DropdownMenu`. Filled buttons have no border to share, so put a
 * `ButtonGroupSeparator` between them.
 *
 * The rules follow the shadcn button group. They count only the parts, the
 * children with a `data-slot`, because an open Base UI menu puts focus guards
 * next to its trigger, and those must not decide which part is the first or
 * the last. Each button keeps its own hover and shadow, as in shadcn.
 */
const buttonGroupVariants = cva(
  "flex w-fit items-stretch *:focus-visible:relative *:focus-visible:z-10 has-[>[data-slot=button-group]]:gap-2 [&>[data-slot=select-trigger]:not([class*='w-'])]:w-fit [&>input]:flex-1",
  {
    variants: {
      orientation: {
        horizontal:
          '[&>[data-slot]:has(~[data-slot])]:rounded-r-none [&>[data-slot]:has(~[data-slot])]:before:rounded-r-none [&>[data-slot]~[data-slot]]:rounded-l-none [&>[data-slot]~[data-slot]]:border-l-0 [&>[data-slot]~[data-slot]]:before:rounded-l-none',
        vertical:
          'flex-col [&>[data-slot]:has(~[data-slot])]:rounded-b-none [&>[data-slot]:has(~[data-slot])]:before:rounded-b-none [&>[data-slot]~[data-slot]]:rounded-t-none [&>[data-slot]~[data-slot]]:border-t-0 [&>[data-slot]~[data-slot]]:before:rounded-t-none',
      },
    },
    defaultVariants: {
      orientation: 'horizontal',
    },
  }
)

function ButtonGroup({
  className,
  orientation = 'horizontal',
  ...props
}: React.ComponentProps<'div'> & VariantProps<typeof buttonGroupVariants>) {
  const variantClasses = getVariantClasses('cn-button-group', {
    orientation: orientation ?? 'horizontal',
  })
  const classes = cn(buttonGroupVariants({ orientation }), className, variantClasses)

  return (
    <div
      role="group"
      data-slot="button-group"
      data-orientation={orientation}
      className={classes}
      {...props}
    />
  )
}

/** A text part in a group, such as a unit in front of an input. */
function ButtonGroupText({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-button-group-text', {})
  const classes = cn(
    "flex items-center gap-2 rounded-lg border bg-muted px-2.5 text-sm font-medium shadow-control [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4",
    className,
    variantClasses
  )

  return <div data-slot="button-group-text" className={classes} {...props} />
}

/**
 * A line between two buttons of a group. Filled buttons need it, because
 * they have no border to share.
 */
function ButtonGroupSeparator({
  className,
  orientation = 'vertical',
  ...props
}: React.ComponentProps<typeof Separator>) {
  const variantClasses = getVariantClasses('cn-button-group-separator', {})
  const classes = cn(
    'relative z-10 m-0! self-stretch bg-input data-vertical:h-auto',
    className,
    variantClasses
  )

  return (
    <Separator
      data-slot="button-group-separator"
      orientation={orientation}
      className={classes}
      {...props}
    />
  )
}

export { ButtonGroup, ButtonGroupSeparator, ButtonGroupText, buttonGroupVariants }
