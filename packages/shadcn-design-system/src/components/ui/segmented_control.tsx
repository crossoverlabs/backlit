import * as React from 'react'
import { cva } from 'class-variance-authority'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

type SegmentedControlSize = 'default' | 'sm'
type SegmentedControlVariant = 'fill' | 'line'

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

const segmentedControlVariants = cva([
  'group/segmented-control flex w-full list-none items-center',
  /* The fill: a row of labels with no frame of its own. */
  'segments-fill:gap-0.5 segments-fill:overflow-x-auto',
  /* On top of a table, the row is the white top of one box with the table:
     round top corners, the edge of the box, and a line under the row. */
  'has-[+:is([data-slot=table-frame],[data-slot=table-container])]:rounded-t-xl has-[+:is([data-slot=table-frame],[data-slot=table-container])]:border has-[+:is([data-slot=table-frame],[data-slot=table-container])]:bg-card has-[+:is([data-slot=table-frame],[data-slot=table-container])]:p-1.5',
  /* The line: the metrics of the tab list's line variant, a rule across the
     row and a bar under the current segment. */
  'segments-line:h-8 segments-line:justify-start segments-line:gap-5 segments-line:border-b segments-line:border-border segments-line:p-[1px]',
])

const segmentedControlItemVariants = cva(
  [
    "relative inline-flex cursor-pointer items-center justify-center gap-1.5 font-medium whitespace-nowrap text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-64 aria-[current=true]:text-foreground [&_[data-slot=indicator]]:size-2 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    /* The fill: the view tab of Shopify. The current segment takes a light
       fill of the text colour, so it reads the same on a light tray and a
       dark one. */
    'segments-fill:rounded-lg segments-fill:hover:bg-foreground/5 segments-fill:aria-[current=true]:bg-foreground/8 dark:segments-fill:aria-[current=true]:bg-foreground/10',
    /* The line: no surface, and a bar drawn over the rule under the row. It
       sets its own metrics and does not read the size, because the row it
       belongs to is the tab list's. */
    'segments-line:h-[calc(100%-1px)] segments-line:rounded-none segments-line:px-0 segments-line:py-0.5 segments-line:text-sm segments-line:text-foreground/60 segments-line:hover:text-foreground segments-line:aria-[current=true]:text-foreground',
    'segments-line:after:absolute segments-line:after:inset-x-0 segments-line:after:bottom-[-5px] segments-line:after:h-0.5 segments-line:after:bg-foreground segments-line:after:opacity-0 segments-line:after:transition-opacity segments-line:aria-[current=true]:after:opacity-100',
  ],
  {
    variants: {
      size: {
        default: 'h-7 px-2.5 text-[0.8rem] has-data-[icon=inline-start]:pl-2',
        sm: "h-6 px-2 text-xs has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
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
 * Its place chooses its look. Inside a card, each segment is a label on the
 * tray and the current one takes a light fill, as the view tabs of Shopify
 * do. Outside a card, the row is underlined and the current segment takes a
 * bar, with the metrics of the tab list's line variant. `variant` sets the
 * look when the place is not the guide; `size` is read by the fill only.
 *
 * A segment holds, in this order: an icon (`data-icon="inline-start"`) or an
 * `Indicator` for a tone, the label, and a `SegmentedControlCount`. The tone
 * is the indicator's colour, and it never colours the label or the fill,
 * which already mark the current segment.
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
  variant,
  children,
  ...props
}: Omit<React.ComponentProps<'ul'>, 'onChange'> & {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  size?: SegmentedControlSize
  /** The look, when the place must not choose it. */
  variant?: SegmentedControlVariant | undefined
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

  const variantClasses = getVariantClasses('cn-segmented-control', {
    size,
    variant: variant ?? 'auto',
  })
  const classes = cn(segmentedControlVariants(), className, variantClasses)

  return (
    <SegmentedControlContext value={contextValue}>
      <ul data-slot="segmented-control" data-variant={variant} className={classes} {...props}>
        {children}
      </ul>
    </SegmentedControlContext>
  )
}

/** One segment. See `SegmentedControl` for the order of its children. */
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

/**
 * The number of items in a segment. It is plain muted text in every place
 * and every tone; a tone goes on the `Indicator` in front of the label.
 */
function SegmentedControlCount({ className, ...props }: React.ComponentProps<'span'>) {
  const variantClasses = getVariantClasses('cn-segmented-control-count', {})
  const classes = cn('font-normal text-muted-foreground tabular-nums', className, variantClasses)

  return <span data-slot="segmented-control-count" className={classes} {...props} />
}

export {
  SegmentedControl,
  SegmentedControlCount,
  SegmentedControlItem,
  segmentedControlItemVariants,
  segmentedControlVariants,
}
