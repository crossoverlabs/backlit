/*
 * @backlit/calendar
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { BooleanField, DateField, EnumField, Field, FieldRole, Tone } from '@backlit/contract'

/**
 * Events laid out over the days they fall on.
 *
 * It is a table with the fields given roles instead of an order. A table's
 * fields are interchangeable — any of them may be drawn first — but a
 * calendar's are not: one of them is when the event starts, and nothing else
 * can stand in for it. So each role is its own property holding the field that
 * fills it, and the events are read under those fields' names, exactly as a
 * table's rows are.
 *
 * The roles are ordinary fields, so everything a field already decides decides
 * the same way here. A status shown as a badge on a record is the same badge on
 * an event, because it is the same field.
 *
 * It holds no other nodes and shows no more of an event than what draws it.
 * What else there is to know about an event is a record of its own, and reaching
 * it is a question about addressing records rather than about calendars.
 */
export type CalendarNode = {
  kind: 'calendar'
  /** Role selections keyed by field name. Fields left out use the display role. */
  roles?: Partial<Record<string, FieldRole>>
  /** What the event is called. */
  title: Field
  /** When it starts. */
  start: DateField
  /**
   * When it ends. Left off for something that happens at a moment rather than
   * over one — a reminder, a delivery — which reads as a point in its day
   * instead of a span across days.
   */
  end?: DateField
  /**
   * Whether the event fills its days rather than sitting at a time in them. It
   * is a field rather than a setting because it is true of some events and not
   * others, and the answer is on the record.
   */
  allDay?: BooleanField
  /**
   * Where the event stands. The option's own tone is what colours it, so a
   * cancelled booking reads as cancelled without a colour ever being sent.
   */
  status?: EnumField
  /**
   * The days this data covers, as the first and last moment of the window.
   *
   * It is stated rather than worked out from the events, because a window with
   * nothing in it is still a window: a month with no bookings has to draw its
   * weeks, and the events cannot say which ones those are.
   */
  range: {
    start: string
    end: string
  }
  /**
   * Whose clock the days are counted on, as an IANA name.
   *
   * Which day an event falls on depends on where you are standing: half past
   * eleven at night in one zone is the next morning in another, and the two
   * put the event in different cells. The producer knows whose calendar this
   * is; the browser only knows whose laptop it is. Left off, the reader's own
   * zone is used.
   */
  timeZone?: string
  /** The events, each keyed by field name, in no particular order. */
  data: Record<string, unknown>[]
}

/**
 * One event, reduced to what a grid needs to place it and draw it.
 *
 * The days are `YYYY-MM-DD` in the calendar's own zone rather than instants,
 * because placing an event is a question about which cell it belongs in, and
 * every answer past that point is arithmetic over days.
 *
 * `to` is the last day the event covers and is never before `from`, so an event
 * always covers at least the day it starts on.
 */
export type CalendarEvent = {
  /** Identifies the event while it is on screen. */
  id: string
  /** What it is called, still raw, so whatever draws it runs it through its field. */
  title: unknown
  /** The first day it covers. */
  from: string
  /** The last day it covers. */
  to: string
  /** Whether it fills its days rather than sitting at a time in them. */
  allDay: boolean
  /** The time it starts at, for events that sit at one. */
  time?: string
  /** What its status means, taken from the option rather than from a colour. */
  tone?: Tone
  /** The event as it arrived, for whatever wants more of it than a bar shows. */
  record: Record<string, unknown>
}

/**
 * Where one event sits in one week: the column it opens in, how many columns it
 * runs for, and which row of bars within the cells it was given.
 *
 * An event crossing a week boundary is placed once per week it appears in, each
 * time clipped to that week — which is what draws it as a bar per row rather
 * than one impossible bar across a wrap.
 */
export type CalendarPlacement = {
  event: CalendarEvent
  /** Which of the seven columns it opens in. */
  column: number
  /** How many columns it covers. */
  span: number
  /** Which row of bars it sits in, counting from the top of the cell. */
  lane: number
}

/**
 * One row of a month grid: the seven days it covers and every event placed
 * across them.
 */
export type CalendarWeek = {
  /**
   * The seven days, as `YYYY-MM-DD`. A week is always seven days long, and the
   * type says so, so a read of the first or the last day needs no check.
   */
  days: [string, string, string, string, string, string, string]
  /** Every event appearing in this week, already placed. */
  placements: CalendarPlacement[]
}

/*
 * Adds the calendar to the protocol's registry of blocks, which is what makes it
 * a block everywhere rather than one this package alone understands. `Block` is
 * read back out of that registry, so from here the calendar stands wherever any
 * block stands, goes into a zone, and is a kind the renderer can be given a
 * component for.
 *
 * It lives in the one module both halves of this package import, because the
 * server that emits the node and the client that draws it each have to be
 * compiled against it.
 */
declare module '@backlit/contract' {
  interface Blocks {
    calendar: CalendarNode
  }
}
