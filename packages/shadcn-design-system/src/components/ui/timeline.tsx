import * as React from 'react'
import { Collapsible as CollapsiblePrimitive } from '@base-ui/react/collapsible'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

type TimelineOrientation = 'vertical' | 'horizontal'
type TimelineStatus = 'completed' | 'current' | 'failed' | 'pending'

const TimelineContext = React.createContext<TimelineOrientation | null>(null)

function useTimelineOrientation(component: string) {
  const orientation = React.use(TimelineContext)

  if (!orientation) {
    throw new Error(`${component} must be used within a Timeline.`)
  }

  return orientation
}

/**
 * Items on a rail, in the order given.
 *
 * `compact` makes the space between the items and between the lines of an
 * item smaller, for a long list of events. It does not remove any part: the
 * caller decides what a compact item shows.
 */
function Timeline({
  className,
  orientation = 'vertical',
  density = 'default',
  ...props
}: React.ComponentProps<'ol'> & {
  orientation?: TimelineOrientation
  density?: 'default' | 'compact'
}) {
  const variantClasses = getVariantClasses('cn-timeline', { orientation, density })
  const classes = cn(
    'group/timeline m-0 list-none p-0',
    orientation === 'vertical' && 'grid grid-cols-[auto_1fr] gap-x-3',
    orientation === 'horizontal' && 'flex w-full flex-row',
    className,
    variantClasses
  )

  return (
    <TimelineContext value={orientation}>
      <ol
        data-slot="timeline"
        data-orientation={orientation}
        data-density={density}
        className={classes}
        {...props}
      />
    </TimelineContext>
  )
}

/** True inside an item that opens and closes. */
const TimelineCollapsibleContext = React.createContext(false)

/**
 * One entry on the rail.
 *
 * An item with `collapsible` opens and closes, as a message in a mail thread
 * does. `TimelineTrigger` in its header opens and closes it. While it is
 * closed, it shows its header and its `TimelinePreview`; the description,
 * the meta and the body show only while it is open. `defaultOpen` sets the
 * first state, and `open` with `onOpenChange` makes it controlled.
 */
function TimelineItem({
  className,
  status = 'pending',
  collapsible = false,
  open,
  defaultOpen,
  onOpenChange,
  children,
  ...props
}: React.ComponentProps<'li'> & {
  status?: TimelineStatus
  collapsible?: boolean
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
}) {
  const orientation = useTimelineOrientation('TimelineItem')
  const variantClasses = getVariantClasses('cn-timeline-item', { status })
  const classes = cn(
    'group/timeline-item min-w-0',
    orientation === 'vertical' && 'col-span-full grid grid-cols-subgrid items-stretch',
    orientation === 'horizontal' &&
      'flex flex-1 flex-col items-center gap-y-3 first:pl-0 last:pr-0',
    className,
    variantClasses
  )
  if (!collapsible) {
    return (
      <li data-slot="timeline-item" data-status={status} className={classes} {...props}>
        {children}
      </li>
    )
  }

  return (
    <TimelineCollapsibleContext value={true}>
      <CollapsiblePrimitive.Root
        render={
          <li data-slot="timeline-item" data-status={status} className={classes} {...props} />
        }
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={(next) => onOpenChange?.(next)}
      >
        {children}
      </CollapsiblePrimitive.Root>
    </TimelineCollapsibleContext>
  )
}

/**
 * The part of the header that opens and closes a `collapsible` item, such
 * as the author and the time of a message. It is a button. Put the actions
 * of the item beside it, not inside it.
 */
function TimelineTrigger({ className, ...props }: CollapsiblePrimitive.Trigger.Props) {
  const variantClasses = getVariantClasses('cn-timeline-trigger', {})
  const classes = cn(
    'flex min-w-0 flex-1 cursor-pointer flex-wrap items-center gap-x-2 gap-y-0.5 rounded-sm text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
    className,
    variantClasses
  )

  return (
    <CollapsiblePrimitive.Trigger data-slot="timeline-trigger" className={classes} {...props} />
  )
}

/**
 * One muted line of the body, cut at the end of the line, that shows while a
 * `collapsible` item is closed.
 */
function TimelinePreview({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-timeline-preview', {})
  const classes = cn(
    'truncate text-sm text-muted-foreground group-data-open/timeline-item:hidden',
    className,
    variantClasses
  )

  return <div data-slot="timeline-preview" className={classes} {...props} />
}

/**
 * The mark of an item. The status of the item sets its look: a completed
 * step is filled with the success colour, a failed step with the
 * destructive colour, and the current step with the text colour. A pending
 * step is an empty ring. Put an icon in it to say more, such as a check or
 * a cross.
 */
function TimelineIndicator({ className, children, ...props }: React.ComponentProps<'div'>) {
  const orientation = useTimelineOrientation('TimelineIndicator')
  const variantClasses = getVariantClasses('cn-timeline-indicator', {})
  const dotClasses = cn(
    'relative z-10 flex size-5 shrink-0 items-center justify-center rounded-full border border-border bg-background [&>svg]:size-3',
    'group-data-[status=completed]/timeline-item:border-success group-data-[status=completed]/timeline-item:bg-success group-data-[status=completed]/timeline-item:text-white',
    'group-data-[status=failed]/timeline-item:border-destructive group-data-[status=failed]/timeline-item:bg-destructive group-data-[status=failed]/timeline-item:text-white',
    'group-data-[status=current]/timeline-item:border-foreground group-data-[status=current]/timeline-item:bg-foreground group-data-[status=current]/timeline-item:text-background',
    className,
    variantClasses
  )

  const connectorClasses = 'bg-border'

  return (
    <div
      data-slot="timeline-indicator-track"
      className={cn(
        'relative flex shrink-0',
        orientation === 'vertical' && 'h-full w-5 flex-col items-center',
        orientation === 'horizontal' && 'w-full flex-row items-center'
      )}
    >
      {orientation === 'horizontal' && (
        <div
          aria-hidden
          data-slot="timeline-connector"
          className={cn('h-px flex-1 group-first/timeline-item:invisible', connectorClasses)}
        />
      )}
      <div data-slot="timeline-indicator" className={dotClasses} {...props}>
        {children}
      </div>
      {orientation === 'vertical' && (
        <div
          aria-hidden
          data-slot="timeline-connector"
          className={cn(
            'absolute top-5 bottom-0 left-1/2 w-px -translate-x-1/2 group-last/timeline-item:hidden',
            connectorClasses
          )}
        />
      )}
      {orientation === 'horizontal' && (
        <div
          aria-hidden
          data-slot="timeline-connector"
          className={cn('h-px flex-1 group-last/timeline-item:invisible', connectorClasses)}
        />
      )}
    </div>
  )
}

/**
 * The mark of an item that shows what it holds, with no look of its own.
 * Put in an `Indicator` for a tone, an `Avatar` for a person, or an icon.
 * `TimelineIndicator` is the mark of a step, and its status sets its look.
 *
 * A small child, such as a dot, is centred on the first line of the title.
 * A taller child, such as an avatar, starts at the top of the item. The
 * connector stops 4px from the child on each side, at any size of child.
 *
 * In a vertical timeline, the mark is a column of 28px at least that
 * starts 4px above the item: a line, the child, a line, with 4px between
 * them. The lines fill what the child leaves, so a small child is centred
 * at 10px, the middle of the first line. The connector below the mark stops
 * 4px above the end of the item, which is where the mark of the next item
 * starts.
 */
function TimelineMarker({ className, children, ...props }: React.ComponentProps<'div'>) {
  const orientation = useTimelineOrientation('TimelineMarker')
  const variantClasses = getVariantClasses('cn-timeline-marker', {})
  const connectorClasses = 'bg-border'

  if (orientation === 'vertical') {
    return (
      <div data-slot="timeline-marker-track" className="flex h-full shrink-0 flex-col items-center">
        <div className="-mt-1 flex min-h-7 flex-col items-center gap-1">
          <div
            aria-hidden
            data-slot="timeline-connector"
            className={cn('w-px flex-1 group-first/timeline-item:invisible', connectorClasses)}
          />
          <div
            data-slot="timeline-marker"
            className={cn('flex shrink-0 items-center justify-center', className, variantClasses)}
            {...props}
          >
            {children}
          </div>
          <div
            aria-hidden
            data-slot="timeline-connector"
            className={cn('w-px flex-1 group-last/timeline-item:invisible', connectorClasses)}
          />
        </div>
        <div
          aria-hidden
          data-slot="timeline-connector"
          className={cn('mb-1 w-px flex-1 group-last/timeline-item:hidden', connectorClasses)}
        />
      </div>
    )
  }

  return (
    <div
      data-slot="timeline-marker-track"
      className="flex w-full shrink-0 flex-row items-center gap-1"
    >
      <div
        aria-hidden
        data-slot="timeline-connector"
        className={cn('h-px flex-1 group-first/timeline-item:invisible', connectorClasses)}
      />
      <div
        data-slot="timeline-marker"
        className={cn('flex shrink-0 items-center justify-center', className, variantClasses)}
        {...props}
      >
        {children}
      </div>
      <div
        aria-hidden
        data-slot="timeline-connector"
        className={cn('h-px flex-1 group-last/timeline-item:invisible', connectorClasses)}
      />
    </div>
  )
}

function TimelineContent({ className, ...props }: React.ComponentProps<'div'>) {
  const orientation = useTimelineOrientation('TimelineContent')
  const variantClasses = getVariantClasses('cn-timeline-content', {})
  const classes = cn(
    'flex min-w-0 flex-col gap-1.5 group-data-[density=compact]/timeline:gap-1',
    orientation === 'vertical' &&
      'group-not-last/timeline-item:pb-6 group-data-[density=compact]/timeline:group-not-last/timeline-item:pb-3',
    orientation === 'horizontal' && 'items-center text-center',
    className,
    variantClasses
  )

  return <div data-slot="timeline-content" className={classes} {...props} />
}

function TimelineHeader({ className, ...props }: React.ComponentProps<'div'>) {
  const orientation = useTimelineOrientation('TimelineHeader')
  const variantClasses = getVariantClasses('cn-timeline-header', {})
  const classes = cn(
    'flex flex-wrap items-center gap-x-2 gap-y-0.5',
    orientation === 'horizontal' && 'flex-col gap-1',
    className,
    variantClasses
  )

  return <div data-slot="timeline-header" className={classes} {...props} />
}

function TimelineTitle({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-timeline-title', {})
  const classes = cn(
    'text-sm leading-snug font-semibold text-foreground',
    className,
    variantClasses
  )

  return <div data-slot="timeline-title" className={classes} {...props} />
}

/**
 * The time of an item, in small muted text. It is a position, not a format:
 * put the component that shows a date value in it, such as `RelativeTime`.
 */
function TimelineDate({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-timeline-date', {})
  const classes = cn('text-xs text-muted-foreground tabular-nums', className, variantClasses)

  return <div data-slot="timeline-date" className={classes} {...props} />
}

/**
 * The controls of an item, such as Reply and a menu, at the end of the
 * header row. They take 4px less than their height above and below, so a
 * button up to 28px high does not make the row higher than the title line,
 * and the title stays level with the mark.
 */
function TimelineActions({ className, ...props }: React.ComponentProps<'div'>) {
  const orientation = useTimelineOrientation('TimelineActions')
  const variantClasses = getVariantClasses('cn-timeline-actions', {})
  const classes = cn(
    'flex shrink-0 items-center gap-1',
    orientation === 'vertical' && '-my-1 ms-auto',
    className,
    variantClasses
  )

  return <div data-slot="timeline-actions" className={classes} {...props} />
}

/**
 * The line under the header, such as the recipients of a message. It holds
 * one value or several; put a `Separator` of the `dot` variant between two
 * values.
 */
function TimelineDescription({ className, ...props }: React.ComponentProps<'div'>) {
  const orientation = useTimelineOrientation('TimelineDescription')
  const variantClasses = getVariantClasses('cn-timeline-description', {})
  const classes = cn(
    'flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-muted-foreground group-data-closed/timeline-item:hidden',
    orientation === 'horizontal' && 'justify-center',
    className,
    variantClasses
  )

  return <div data-slot="timeline-description" className={classes} {...props} />
}

/**
 * A line of small values, such as the channel or a count. Put a `Separator`
 * of the `dot` variant between two values.
 */
function TimelineMeta({ className, ...props }: React.ComponentProps<'div'>) {
  const orientation = useTimelineOrientation('TimelineMeta')
  const variantClasses = getVariantClasses('cn-timeline-meta', {})
  const classes = cn(
    'flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground group-data-closed/timeline-item:hidden',
    orientation === 'horizontal' && 'justify-center',
    className,
    variantClasses
  )

  return <div data-slot="timeline-meta" className={classes} {...props} />
}

/**
 * The content under the header. In a `collapsible` item it shows only while
 * the item is open; the text of a closed item stays findable with the find
 * command of the browser, which opens the item.
 */
function TimelineBody({ className, ...props }: React.ComponentProps<'div'>) {
  const collapsible = React.use(TimelineCollapsibleContext)
  const variantClasses = getVariantClasses('cn-timeline-body', {})
  const classes = cn(className, variantClasses)

  if (collapsible) {
    return (
      <CollapsiblePrimitive.Panel
        hiddenUntilFound
        data-slot="timeline-body"
        className={classes}
        {...props}
      />
    )
  }

  return <div data-slot="timeline-body" className={classes} {...props} />
}

export {
  Timeline,
  TimelineItem,
  TimelineIndicator,
  TimelineMarker,
  TimelineContent,
  TimelineHeader,
  TimelineTitle,
  TimelineDate,
  TimelineActions,
  TimelineDescription,
  TimelineMeta,
  TimelinePreview,
  TimelineTrigger,
  TimelineBody,
}
