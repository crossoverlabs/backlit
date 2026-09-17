/*
 * @backlit/calendar
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { useMemo } from 'react'

import { FieldValue } from '@backlit/ui/primitives'
import type { Tone } from '@backlit/contract'
import {
  Card,
  cn,
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@backlit/shadcn-design-system'

import type { CalendarNode, CalendarPlacement, CalendarWeek } from '../types.ts'
import { dayOf, LANES_PER_DAY, overflowOf, toEvents, toWeeks } from './month.ts'

/**
 * How each meaning colours a bar. The tone comes from the status option the
 * producer declared, so what arrives is a meaning and the palette stays the
 * host's.
 */
const TONES = {
  neutral: 'bg-muted text-muted-foreground',
  info: 'bg-info/15 text-info-foreground',
  success: 'bg-success/15 text-success-foreground',
  warning: 'bg-warning/15 text-warning-foreground',
  danger: 'bg-destructive/15 text-destructive-foreground',
} as const satisfies Record<Tone, string>

/**
 * The weekday headings, in the order the grid runs them.
 *
 * They are read off the first week rather than written down, so a reader whose
 * week opens on Sunday sees Sunday first without anything here knowing which
 * day that is.
 */
function Weekdays({ week }: { week: CalendarWeek }): React.ReactElement {
  const format = new Intl.DateTimeFormat(undefined, { weekday: 'short', timeZone: 'UTC' })

  return (
    <div className="grid grid-cols-7 border-b">
      {week.days.map((day) => (
        <div
          key={day}
          className="text-muted-foreground px-2 py-1.5 text-center text-xs font-medium"
        >
          {format.format(new Date(`${day}T00:00:00Z`))}
        </div>
      ))}
    </div>
  )
}

/**
 * One event drawn as a bar across the days it covers.
 *
 * The name goes through its own field, so a calendar over any resource shows the
 * name the way that resource's field says to. The time sits in front of it for
 * an event that happens at one, and is left off an event that fills its days.
 */
function EventBar({
  node,
  placement,
}: {
  node: CalendarNode
  placement: CalendarPlacement
}): React.ReactElement {
  const { event } = placement

  return (
    <div
      className={cn('mx-1 truncate rounded px-1.5 py-0.5 text-xs', TONES[event.tone ?? 'neutral'])}
      style={{
        gridColumn: `${placement.column + 1} / span ${placement.span}`,
        gridRow: placement.lane + 2,
      }}
      title={typeof event.title === 'string' ? event.title : undefined}
    >
      {event.time !== undefined && (
        <span className="mr-1 tabular-nums opacity-70">{event.time}</span>
      )}
      <FieldValue
        field={node.title}
        role={node.roles?.[node.title.name] ?? 'display'}
        value={event.title}
      />
    </div>
  )
}

/**
 * One week: seven days, with the events laid across them.
 *
 * It is a single grid, seven columns wide and one row per line of content — the
 * day numbers, then a row per lane, then the counts. The cells are drawn first
 * as backgrounds spanning every row, and everything else sits on top in the row
 * it belongs to. That is what lets a bar cross four days: it spans four columns
 * of the same grid, which it could not do nested inside a cell.
 */
function Week({
  node,
  week,
  inRange,
}: {
  node: CalendarNode
  week: CalendarWeek
  inRange: (day: string) => boolean
}): React.ReactElement {
  const hidden = overflowOf(week)
  const shown = week.placements.filter((placement) => placement.lane < LANES_PER_DAY)

  return (
    <div
      className="grid grid-cols-7 gap-y-0.5 border-b pb-1 last:border-b-0"
      style={{ gridTemplateRows: `auto repeat(${LANES_PER_DAY}, minmax(1.25rem, auto)) auto` }}
    >
      {week.days.map((day, index) => (
        <div
          key={`cell-${day}`}
          className={cn('min-h-28 border-r last:border-r-0', !inRange(day) && 'bg-muted/30')}
          style={{ gridColumn: index + 1, gridRow: '1 / -1' }}
        />
      ))}

      {week.days.map((day, index) => (
        <div
          key={`number-${day}`}
          className={cn(
            'px-1.5 pt-1.5 pb-1 text-xs font-medium tabular-nums',
            inRange(day) ? 'text-foreground' : 'text-muted-foreground/60'
          )}
          style={{ gridColumn: index + 1, gridRow: 1 }}
        >
          {Number(day.slice(8))}
        </div>
      ))}

      {shown.map((placement) => (
        <EventBar
          key={`${placement.event.id}-${placement.column}`}
          node={node}
          placement={placement}
        />
      ))}

      {hidden.map((count, index) =>
        count > 0 ? (
          <div
            key={`more-${week.days[index]}`}
            className="text-muted-foreground px-1.5 text-[11px]"
            style={{ gridColumn: index + 1, gridRow: LANES_PER_DAY + 2 }}
          >
            +{count} more
          </div>
        ) : null
      )}
    </div>
  )
}

/**
 * Renders a `calendar` node: events laid out over the days they fall on.
 *
 * The grid runs in whole weeks over the window the node declared, so the days
 * either side of it are drawn but dimmed — a month always shows the tail of the
 * one before it, and those days are context rather than content.
 *
 * Which month is on screen is the producer's answer, not this component's. There
 * is nothing to page with, because paging would change what has to be fetched
 * and a control that cannot do that is worse than no control.
 */
export function CalendarBlock({ node }: { node: CalendarNode }): React.ReactElement {
  const { events, weeks } = useMemo(() => {
    const placed = toEvents(node)
    return { events: placed, weeks: toWeeks(node, placed) }
  }, [node])

  const opens = dayOf(node.range.start, node.timeZone)
  const closes = dayOf(node.range.end, node.timeZone)
  const inRange = (day: string) =>
    opens !== undefined && closes !== undefined ? day >= opens && day <= closes : true

  const [opening] = weeks

  if (opening === undefined) {
    return (
      <Card className="p-0">
        <Empty>
          <EmptyHeader>
            <EmptyTitle>Nothing to show</EmptyTitle>
            <EmptyDescription>This calendar covers no days.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      </Card>
    )
  }

  return (
    <div className="overflow-hidden p-0">
      <Weekdays week={opening} />
      {weeks.map((week) => (
        <Week key={week.days[0]} node={node} week={week} inRange={inRange} />
      ))}
      {events.length === 0 && (
        <div className="text-muted-foreground border-t px-3 py-2 text-xs">
          No events in this period.
        </div>
      )}
    </div>
  )
}
