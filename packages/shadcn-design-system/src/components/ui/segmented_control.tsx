import * as React from 'react'
import { cva } from 'class-variance-authority'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

type SegmentedControlSize = 'default' | 'sm'
type SegmentedControlVariant = 'default' | 'line'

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

const segmentedControlVariants = cva('group/segmented-control list-none items-center', {
  variants: {
    variant: {
      default: 'inline-flex w-fit gap-0.5 rounded-lg border border-input bg-muted/50 p-0.5',
      /* The metrics are the tab list's line variant, so a row of segments over
         a table reads the same as a row of tabs over one. */
      line: 'flex h-8 w-full justify-start gap-5 rounded-none border-b border-border p-[1px]',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
})

const segmentedControlItemVariants = cva(
  [
    "relative inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-md font-medium whitespace-nowrap text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-64 aria-[current=true]:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    /* The pill: the current segment takes a raised surface of its own. */
    'group-data-[variant=default]/segmented-control:aria-[current=true]:bg-background group-data-[variant=default]/segmented-control:aria-[current=true]:shadow-xs',
    /* The line: no surface, and a bar drawn over the rule under the row. */
    'group-data-[variant=line]/segmented-control:rounded-none group-data-[variant=line]/segmented-control:px-0 group-data-[variant=line]/segmented-control:after:absolute group-data-[variant=line]/segmented-control:after:inset-x-0 group-data-[variant=line]/segmented-control:after:bottom-[-5px] group-data-[variant=line]/segmented-control:after:h-0.5 group-data-[variant=line]/segmented-control:after:bg-foreground group-data-[variant=line]/segmented-control:after:opacity-0 group-data-[variant=line]/segmented-control:after:transition-opacity group-data-[variant=line]/segmented-control:aria-[current=true]:after:opacity-100',
    /* The line sets its own metrics and its size is not read, because the row
       it belongs to is the tab list's. Each rule is scoped to the variant, so
       it outranks the size it sits beside rather than depending on the order
       the two are written in. */
    'group-data-[variant=line]/segmented-control:h-[calc(100%-1px)] group-data-[variant=line]/segmented-control:py-0.5 group-data-[variant=line]/segmented-control:text-sm group-data-[variant=line]/segmented-control:text-foreground/60 group-data-[variant=line]/segmented-control:hover:text-foreground group-data-[variant=line]/segmented-control:aria-[current=true]:text-foreground',
    'group-data-[variant=line]/segmented-control:[&_[data-slot=badge]]:h-5 group-data-[variant=line]/segmented-control:[&_[data-slot=badge]]:px-2',
  ],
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
 * Two variants: `default` draws each segment as a pill on a matted row that is
 * only as wide as its segments, and `line` fills the width of what holds it,
 * with a rule across the row and a bar under the current segment. The
 * `line` variant has the look of a tab list on purpose, to sit above a table
 * the way the dashboard does, but what it reports does not change. It takes
 * the tab list's metrics down to the pixel, so the two never read as two
 * different controls, and it sets them itself — `size` is not read for `line`.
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
  variant = 'default',
  children,
  ...props
}: Omit<React.ComponentProps<'ul'>, 'onChange'> & {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  size?: SegmentedControlSize
  variant?: SegmentedControlVariant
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

  const variantClasses = getVariantClasses('cn-segmented-control', { size, variant })
  const classes = cn(segmentedControlVariants({ variant }), className, variantClasses)

  return (
    <SegmentedControlContext value={contextValue}>
      <ul data-slot="segmented-control" data-variant={variant} className={classes} {...props}>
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

export {
  SegmentedControl,
  SegmentedControlItem,
  segmentedControlItemVariants,
  segmentedControlVariants,
}
