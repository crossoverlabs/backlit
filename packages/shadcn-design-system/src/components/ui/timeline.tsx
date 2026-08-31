import * as React from "react"

import { getVariantClasses } from "@/lib/get-variant-classes"
import { cn } from "@/lib/utils"

type TimelineOrientation = "vertical" | "horizontal"
type TimelineStatus = "completed" | "current" | "pending"

type TimelineContextValue = {
  orientation: TimelineOrientation
}

const TimelineContext = React.createContext<TimelineContextValue | null>(null)

function useTimelineContext(component: string) {
  const context = React.useContext(TimelineContext)

  if (!context) {
    throw new Error(`${component} must be used within a Timeline.`)
  }

  return context
}

function Timeline({
  className,
  orientation = "vertical",
  ...props
}: React.ComponentProps<"ol"> & {
  orientation?: TimelineOrientation
}) {
  const variantClasses = getVariantClasses("cn-timeline", { orientation })
  const classes = cn(
    "m-0 flex list-none p-0",
    orientation === "vertical" && "flex-col",
    orientation === "horizontal" && "w-full flex-row",
    className,
    variantClasses
  )

  return (
    <TimelineContext.Provider value={{ orientation }}>
      <ol
        data-slot="timeline"
        data-orientation={orientation}
        className={classes}
        {...props}
      />
    </TimelineContext.Provider>
  )
}

function TimelineItem({
  className,
  status = "pending",
  ...props
}: React.ComponentProps<"li"> & {
  status?: TimelineStatus
}) {
  const { orientation } = useTimelineContext("TimelineItem")
  const variantClasses = getVariantClasses("cn-timeline-item", { status })
  const classes = cn(
    "group/timeline-item min-w-0",
    orientation === "vertical" &&
      "grid grid-cols-[auto_1fr] items-stretch gap-x-3",
    orientation === "horizontal" &&
      "flex flex-1 flex-col items-center gap-y-3 first:pl-0 last:pr-0",
    className,
    variantClasses
  )

  return (
    <li
      data-slot="timeline-item"
      data-status={status}
      className={classes}
      {...props}
    />
  )
}

function TimelineIndicator({
  className,
  children,
  ...props
}: React.ComponentProps<"div">) {
  const { orientation } = useTimelineContext("TimelineIndicator")
  const variantClasses = getVariantClasses("cn-timeline-indicator", {})
  const dotClasses = cn(
    "relative z-10 flex size-5 shrink-0 items-center justify-center rounded-full border border-border bg-background [&>svg]:size-3",
    className,
    variantClasses
  )

  const connectorClasses = "bg-border"

  return (
    <div
      data-slot="timeline-indicator-track"
      className={cn(
        "relative flex shrink-0",
        orientation === "vertical" && "h-full w-5 flex-col items-center",
        orientation === "horizontal" && "w-full flex-row items-center"
      )}
    >
      {orientation === "horizontal" && (
        <div
          aria-hidden
          data-slot="timeline-connector"
          className={cn(
            "h-px flex-1 group-first/timeline-item:invisible",
            connectorClasses
          )}
        />
      )}
      <div data-slot="timeline-indicator" className={dotClasses} {...props}>
        {children}
      </div>
      {orientation === "vertical" && (
        <div
          aria-hidden
          data-slot="timeline-connector"
          className={cn(
            "absolute top-5 bottom-0 left-1/2 w-px -translate-x-1/2 group-last/timeline-item:hidden",
            connectorClasses
          )}
        />
      )}
      {orientation === "horizontal" && (
        <div
          aria-hidden
          data-slot="timeline-connector"
          className={cn(
            "h-px flex-1 group-last/timeline-item:invisible",
            connectorClasses
          )}
        />
      )}
    </div>
  )
}

function TimelineContent({ className, ...props }: React.ComponentProps<"div">) {
  const { orientation } = useTimelineContext("TimelineContent")
  const variantClasses = getVariantClasses("cn-timeline-content", {})
  const classes = cn(
    "flex min-w-0 flex-col gap-1.5 pb-6 group-last/timeline-item:pb-0",
    orientation === "horizontal" && "items-center pb-0 text-center",
    className,
    variantClasses
  )

  return <div data-slot="timeline-content" className={classes} {...props} />
}

function TimelineHeader({ className, ...props }: React.ComponentProps<"div">) {
  const { orientation } = useTimelineContext("TimelineHeader")
  const variantClasses = getVariantClasses("cn-timeline-header", {})
  const classes = cn(
    "flex flex-wrap items-center gap-x-2 gap-y-0.5",
    orientation === "horizontal" && "flex-col gap-1",
    className,
    variantClasses
  )

  return <div data-slot="timeline-header" className={classes} {...props} />
}

function TimelineTitle({ className, ...props }: React.ComponentProps<"div">) {
  const variantClasses = getVariantClasses("cn-timeline-title", {})
  const classes = cn(
    "text-sm leading-snug font-semibold text-foreground",
    className,
    variantClasses
  )

  return <div data-slot="timeline-title" className={classes} {...props} />
}

function TimelineDate({ className, ...props }: React.ComponentProps<"time">) {
  const variantClasses = getVariantClasses("cn-timeline-date", {})
  const classes = cn(
    "text-xs text-muted-foreground tabular-nums",
    className,
    variantClasses
  )

  return <time data-slot="timeline-date" className={classes} {...props} />
}

function TimelineBody({ className, ...props }: React.ComponentProps<"div">) {
  const variantClasses = getVariantClasses("cn-timeline-body", {})

  return (
    <div
      data-slot="timeline-body"
      className={cn(className, variantClasses)}
      {...props}
    />
  )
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
