/*
 * @backlit/calendar
 *
 * (c) Backlit
 *
 * Turning a calendar node into the weeks a month grid draws. Everything here is
 * arithmetic over days: no component, no React, and nothing that reads a value
 * without going through the fields the node declared.
 */

import type { CalendarEvent, CalendarNode, CalendarPlacement, CalendarWeek } from '../types.ts'

/** How many events a day shows before the rest become a count. */
const LANES_PER_DAY = 3

/** Milliseconds in a day, for stepping from one day to the next. */
const DAY = 86_400_000

/**
 * The day an instant falls on, in a given zone, as `YYYY-MM-DD`.
 *
 * The zone is the whole point: half past eleven at night in Berlin is the next
 * morning in Tokyo, and the two put the event in different cells. Formatting to
 * parts is what gets at the wall-clock date without going through a second
 * `Date` in the reader's own zone.
 *
 * An unparseable value gives back `undefined`, so an event with no usable start
 * is left out rather than drawn on a day the reader cannot explain.
 */
export function dayOf(value: unknown, timeZone: string | undefined): string | undefined {
  if (typeof value !== 'string') {
    return undefined
  }

  const at = new Date(value)
  if (Number.isNaN(at.getTime())) {
    return undefined
  }

  const parts = new Intl.DateTimeFormat('en-US', {
    ...(timeZone !== undefined && { timeZone }),
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(at)

  const read = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value

  const year = read('year')
  const month = read('month')
  const day = read('day')

  return year && month && day ? `${year}-${month}-${day}` : undefined
}

/**
 * The time of day an instant falls at, in a given zone, for the label on a timed
 * event. All-day events never reach this, since a time on one says nothing.
 */
export function timeOf(value: unknown, timeZone: string | undefined): string | undefined {
  if (typeof value !== 'string') {
    return undefined
  }

  const at = new Date(value)
  if (Number.isNaN(at.getTime())) {
    return undefined
  }

  return new Intl.DateTimeFormat(undefined, {
    ...(timeZone !== undefined && { timeZone }),
    timeStyle: 'short',
  }).format(at)
}

/**
 * Which weekday a week starts on for this reader, as a day of the week where
 * Sunday is 0.
 *
 * Where a week begins is a fact about the reader rather than about the events,
 * so it comes from their locale and never from the node. Not every engine can
 * answer, and the ones that cannot fall back to Monday.
 */
function firstDayOfWeek(): number {
  const locale = new Intl.Locale(
    typeof navigator === 'undefined' ? 'en-US' : navigator.language
  ) as Intl.Locale & { getWeekInfo?: () => { firstDay: number } }

  // The answer runs Monday to Sunday as 1 to 7, where the rest of this file
  // counts from Sunday as 0.
  const firstDay = locale.getWeekInfo?.().firstDay ?? 1
  return firstDay % 7
}

/**
 * Steps a `YYYY-MM-DD` day forward by a number of days.
 *
 * It goes through UTC deliberately. These are calendar days already resolved in
 * the calendar's own zone, so stepping them anywhere else would drag the
 * reader's offset back into arithmetic that is finished with zones.
 */
function addDays(day: string, count: number): string {
  return new Date(new Date(`${day}T00:00:00Z`).getTime() + count * DAY).toISOString().slice(0, 10)
}

/**
 * Reduces the node's events to what the grid needs to place and draw them.
 *
 * Every value is read under the key of the field the node declared for that
 * role, so a calendar over any resource reads the same way here. An event whose
 * start will not parse is dropped: there is no day to put it on, and a defect
 * has already been reported where the node was built.
 *
 * An event's last day is its end where it has one, and its start where it does
 * not, so an event that runs over a span covers every day between the two.
 */
export function toEvents(node: CalendarNode): CalendarEvent[] {
  const { title, start, end, allDay, status, timeZone } = node
  const events: CalendarEvent[] = []

  for (const [index, record] of node.data.entries()) {
    const from = dayOf(record[start.name], timeZone)
    if (from === undefined) {
      continue
    }

    const to = (end && dayOf(record[end.name], timeZone)) ?? from
    const fills = allDay ? record[allDay.name] === true : false
    const option = status?.options.find((candidate) => candidate.value === record[status.name])
    const time = fills ? undefined : timeOf(record[start.name], timeZone)

    events.push({
      // Nothing on the wire identifies an event, so its position stands in. The
      // list is rebuilt whenever the node changes, so the two change together.
      id: String(index),
      title: record[title.name],
      from,
      to: to < from ? from : to,
      allDay: fills,
      ...(time !== undefined && { time }),
      ...(option?.tone !== undefined && { tone: option.tone }),
      record,
    })
  }

  return events
}

/**
 * Places the events into the weeks that cover the node's range.
 *
 * The grid runs in whole weeks, so it starts on the first day of the week the
 * range opens in and ends on the last day of the week it closes in — which is
 * why a month draws the tail of the month before it.
 *
 * Within a week each event takes a run of columns and sits in the first lane
 * that run is free in, so an event spanning several days draws as one bar and
 * nothing overlaps. Longer events are placed first, which keeps the bars that
 * cross the week at the top instead of threading between shorter ones.
 *
 * Lanes past the third are still placed. Whether they are drawn or counted is
 * the component's call, and the count is only right if the placement happened.
 */
export function toWeeks(node: CalendarNode, events: CalendarEvent[]): CalendarWeek[] {
  const timeZone = node.timeZone
  const opens = dayOf(node.range.start, timeZone)
  const closes = dayOf(node.range.end, timeZone)

  if (opens === undefined || closes === undefined || closes < opens) {
    return []
  }

  const startsOn = firstDayOfWeek()
  const lead = (new Date(`${opens}T00:00:00Z`).getUTCDay() - startsOn + 7) % 7
  const tail = (startsOn + 6 - new Date(`${closes}T00:00:00Z`).getUTCDay() + 7) % 7

  const first = addDays(opens, -lead)
  const last = addDays(closes, tail)

  const ordered = [...events].sort((a, b) => {
    if (a.from !== b.from) return a.from < b.from ? -1 : 1
    const span = spanOf(b) - spanOf(a)
    return span === 0 ? 0 : span
  })

  const weeks: CalendarWeek[] = []

  for (let day = first; day <= last; day = addDays(day, 7)) {
    const days: CalendarWeek['days'] = [
      day,
      addDays(day, 1),
      addDays(day, 2),
      addDays(day, 3),
      addDays(day, 4),
      addDays(day, 5),
      addDays(day, 6),
    ]
    const closesOn = days[6]
    const placements: CalendarPlacement[] = []

    // Which columns each lane has already taken in this week, so a run can be
    // tested against a lane without walking the placements again.
    const lanes: boolean[][] = []

    for (const event of ordered) {
      if (event.to < day || event.from > closesOn) {
        continue
      }

      const column = Math.max(0, days.indexOf(event.from < day ? day : event.from))
      const until = event.to > closesOn ? 6 : days.indexOf(event.to)
      const span = until - column + 1

      const free = lanes.findIndex((taken) =>
        days.every((_, index) => index < column || index > until || !taken[index])
      )

      // A lane that has room takes the run. Where none has, a new one opens at
      // the end and is held here, so the columns below are marked on the lane
      // itself rather than through its index.
      const lane = free === -1 ? lanes.length : free
      const taken = lanes[lane] ?? []

      if (free === -1) {
        lanes.push(taken)
      }

      for (let index = column; index <= until; index++) {
        taken[index] = true
      }

      placements.push({ event, column, span, lane })
    }

    weeks.push({ days, placements })
  }

  return weeks
}

/**
 * How many days an event covers, counting both ends.
 */
function spanOf(event: CalendarEvent): number {
  return (
    (new Date(`${event.to}T00:00:00Z`).getTime() - new Date(`${event.from}T00:00:00Z`).getTime()) /
      DAY +
    1
  )
}

/**
 * Splits a week's placements into the ones a day shows and the ones it counts.
 *
 * A day showing three events and hiding four reads better than seven squeezed
 * into a cell, and the count is per day rather than per week because that is
 * where the reader is looking.
 */
export function overflowOf(week: CalendarWeek): number[] {
  return week.days.map((day) => {
    return week.placements.filter((placement) => {
      const covers = placement.event.from <= day && placement.event.to >= day && day >= week.days[0]
      return covers && placement.lane >= LANES_PER_DAY
    }).length
  })
}

export { LANES_PER_DAY }
