import * as React from 'react'
import { cva } from 'class-variance-authority'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

type SegmentedControlSize = 'default' | 'sm'

type SegmentedControlContextValue = {
  current: string | undefined
  size: SegmentedControlSize
  select: (value: string) => void
}

const SegmentedControlContext = React.createContext<SegmentedControlContextValue | null>(null)

function useSegmentedControl(): SegmentedControlContextValue {
  const context = React.use(SegmentedControlContext)

  if (context === null) {
    throw new Error('SegmentedControlItem must be used inside a SegmentedControl.')
  }

  return context
}

const segmentedControlItemVariants = cva(
  "relative inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-md font-medium whitespace-nowrap text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-64 aria-[current=true]:bg-background aria-[current=true]:text-foreground aria-[current=true]:shadow-xs [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      size: {
        default:
          'h-7 px-2.5 text-sm has-data-[icon=inline-start]:pl-2 [&_[data-slot=badge]]:h-4.5 [&_[data-slot=badge]]:px-1.5',
        sm: "h-6 px-2 text-xs has-data-[icon=inline-start]:pl-1.5 [&_[data-slot=badge]]:h-4 [&_[data-slot=badge]]:px-1 [&_svg:not([class*='size-'])]:size-3.5",
      },
    },
    defaultVariants: {
      size: 'default',
    },
  }
)

/**
 * A row of segments where exactly one is current. It applies the choice at
 * once, so it suits a filter, a sort or a view chooser.
 *
 * It is not a tab list and not a toggle group. A tab list switches panels,
 * and a toggle button reports on or off. A segment reports that it is the
 * current one of the set, with `aria-current`.
 *
 * Every segment is tabbable, and the arrow keys do nothing. Give the list a
 * name with `aria-label` or `aria-labelledby`.
 */
function SegmentedControl({
  className,
  value,
  defaultValue,
  onValueChange,
  size = 'default',
  children,
  ...props
}: Omit<React.ComponentProps<'ul'>, 'onChange'> & {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  size?: SegmentedControlSize
}) {
  const [held, setHeld] = React.useState(defaultValue)
  const current = value ?? held

  const select = React.useCallback(
    (next: string) => {
      if (value === undefined) {
        setHeld(next)
      }

      onValueChange?.(next)
    },
    [value, onValueChange]
  )

  const contextValue = React.useMemo<SegmentedControlContextValue>(
    () => ({ current, size, select }),
    [current, size, select]
  )

  const variantClasses = getVariantClasses('cn-segmented-control', { size })
  const classes = cn(
    'inline-flex w-fit list-none items-center gap-0.5 rounded-lg border border-input bg-muted/50 p-0.5',
    className,
    variantClasses
  )

  return (
    <SegmentedControlContext value={contextValue}>
      <ul data-slot="segmented-control" className={classes} {...props}>
        {children}
      </ul>
    </SegmentedControlContext>
  )
}

/**
 * One segment. Put the leading visual first with `data-icon="inline-start"`,
 * then the text, then the count. A count draws as a `Badge`, or as text the
 * caller styles.
 */
function SegmentedControlItem({
  className,
  value,
  onClick,
  children,
  ...props
}: Omit<React.ComponentProps<'button'>, 'value'> & {
  value: string
}) {
  const { current, size, select } = useSegmentedControl()
  const selected = current === value

  const variantClasses = getVariantClasses('cn-segmented-control-item', { size })
  const classes = cn(segmentedControlItemVariants({ size }), className, variantClasses)

  return (
    <li data-slot="segmented-control-item" className="flex">
      <button
        type="button"
        data-slot="segmented-control-button"
        aria-current={selected ? 'true' : undefined}
        className={classes}
        onClick={(event) => {
          onClick?.(event)
          select(value)
        }}
        {...props}
      >
        {children}
      </button>
    </li>
  )
}

export { SegmentedControl, SegmentedControlItem, segmentedControlItemVariants }
