import * as React from 'react'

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

function Timeline({
  className,
  orientation = 'vertical',
  ...props
}: React.ComponentProps<'ol'> & {
  orientation?: TimelineOrientation
}) {
  const variantClasses = getVariantClasses('cn-timeline', { orientation })
  const classes = cn(
    'm-0 flex list-none p-0',
    orientation === 'vertical' && 'flex-col',
    orientation === 'horizontal' && 'w-full flex-row',
    className,
    variantClasses
  )

  return (
    <TimelineContext value={orientation}>
      <ol data-slot="timeline" data-orientation={orientation} className={classes} {...props} />
    </TimelineContext>
  )
}

function TimelineItem({
  className,
  status = 'pending',
  ...props
}: React.ComponentProps<'li'> & {
  status?: TimelineStatus
}) {
  const orientation = useTimelineOrientation('TimelineItem')
  const variantClasses = getVariantClasses('cn-timeline-item', { status })
  const classes = cn(
    'group/timeline-item min-w-0',
    orientation === 'vertical' && 'grid grid-cols-[auto_1fr] items-stretch gap-x-3',
    orientation === 'horizontal' &&
      'flex flex-1 flex-col items-center gap-y-3 first:pl-0 last:pr-0',
    className,
    variantClasses
  )

  return <li data-slot="timeline-item" data-status={status} className={classes} {...props} />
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

function TimelineContent({ className, ...props }: React.ComponentProps<'div'>) {
  const orientation = useTimelineOrientation('TimelineContent')
  const variantClasses = getVariantClasses('cn-timeline-content', {})
  const classes = cn(
    'flex min-w-0 flex-col gap-1.5 pb-6 group-last/timeline-item:pb-0',
    orientation === 'horizontal' && 'items-center pb-0 text-center',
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

function TimelineDate({ className, ...props }: React.ComponentProps<'time'>) {
  const variantClasses = getVariantClasses('cn-timeline-date', {})
  const classes = cn('text-xs text-muted-foreground tabular-nums', className, variantClasses)

  return <time data-slot="timeline-date" className={classes} {...props} />
}

function TimelineBody({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-timeline-body', {})

  return <div data-slot="timeline-body" className={cn(className, variantClasses)} {...props} />
}

export {
  Timeline,
  TimelineItem,
  TimelineIndicator,
  TimelineContent,
  TimelineHeader,
  TimelineTitle,
  TimelineDate,
  TimelineBody,
}
