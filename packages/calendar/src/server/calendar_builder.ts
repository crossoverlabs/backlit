/*
 * @backlit/calendar
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { warnOnDefect, type RequestContext } from '@backlit/sdk'
import { TO_NODE, VALUE_FOR } from '@backlit/sdk/symbols'
import type { BooleanField, DateField, EnumField, Field, FieldRole } from '@backlit/contract'
import type {
  DefectReporter,
  FieldBuilderContract,
  GetFieldRoleSelectionsFor,
  Nodeable,
  ReportDefect,
} from '@backlit/sdk/types'

import type { CalendarNode } from '../types.ts'

/**
 * Builds the calendar node: events laid out over the days they fall on.
 *
 * Each role is a field, so every value is converted to what the protocol expects
 * for that field's kind before it is sent, and a value that cannot be converted
 * is left out and reported rather than failing the calendar.
 *
 * A name and a start are given to the constructor, because a calendar can draw
 * neither an event with nothing to call it nor one with no day to put it on.
 */
type AnyFieldBuilder = FieldBuilderContract<string>
type DateFieldBuilder = AnyFieldBuilder & Nodeable<DateField>
type BooleanFieldBuilder = AnyFieldBuilder & Nodeable<BooleanField>
type EnumFieldBuilder = AnyFieldBuilder & Nodeable<EnumField>

export class CalendarBuilder<
  Title extends AnyFieldBuilder = AnyFieldBuilder,
  Start extends DateFieldBuilder = DateFieldBuilder,
  End extends DateFieldBuilder = never,
  AllDay extends BooleanFieldBuilder = never,
  Status extends EnumFieldBuilder = never,
> implements Nodeable<CalendarNode> {
  /** What an event is called. */
  #title: Nodeable<Field>

  /** When an event starts. */
  #start: Nodeable<DateField>

  /** When an event ends, for events that run over a span. */
  #end: Nodeable<DateField> | undefined

  /** Whether an event fills its days rather than sitting at a time in them. */
  #allDay: Nodeable<BooleanField> | undefined

  /** Where an event stands, whose option tone is what colours it. */
  #status: Nodeable<EnumField> | undefined

  /** The days this calendar covers. */
  #range: CalendarNode['range'] | undefined

  /** Whose clock the days are counted on. */
  #timeZone: string | undefined

  /** The events to show, each keyed by field name. */
  #data: Record<string, unknown>[] = []

  /** The role selected for each field that does not use the display role. */
  #roles: Partial<Record<string, FieldRole>> = {}

  /** Where a value that could not be converted gets reported. */
  #onDefect: DefectReporter = warnOnDefect

  /**
   * Takes the fields holding an event's name and its start.
   */
  constructor(title: Title, start: Start) {
    this.#title = title
    this.#start = start
  }

  /**
   * Sets the field holding when an event ends, which is what lets an event run
   * across more than one day. Without it, every event is a point in its day.
   */
  setEnd<const Builder extends DateFieldBuilder>(
    field: Builder
  ): CalendarBuilder<Title, Start, Builder, AllDay, Status> {
    this.#end = field
    return this as unknown as CalendarBuilder<Title, Start, Builder, AllDay, Status>
  }

  /**
   * Sets the field saying whether an event fills its days rather than sitting at
   * a time in them.
   */
  setAllDay<const Builder extends BooleanFieldBuilder>(
    field: Builder
  ): CalendarBuilder<Title, Start, End, Builder, Status> {
    this.#allDay = field
    return this as unknown as CalendarBuilder<Title, Start, End, Builder, Status>
  }

  /**
   * Sets the field holding where an event stands. Its options carry their own
   * tones, and those are what colour the event.
   */
  setStatus<const Builder extends EnumFieldBuilder>(
    field: Builder
  ): CalendarBuilder<Title, Start, End, AllDay, Builder> {
    this.#status = field
    return this as unknown as CalendarBuilder<Title, Start, End, AllDay, Builder>
  }

  /**
   * Sets the days this calendar covers, as the first and last moment of the
   * window. A window with no events in it still draws its days, which is why
   * this is said rather than worked out from the events.
   */
  setRange(start: Date | string, end: Date | string) {
    this.#range = {
      start: start instanceof Date ? start.toISOString() : start,
      end: end instanceof Date ? end.toISOString() : end,
    }
    return this
  }

  /**
   * Sets whose clock the days are counted on, as an IANA name such as
   * `Europe/Berlin`. Left unset, each reader's own zone is used, and an event
   * late at night lands on a different day for different readers.
   */
  setTimeZone(name: string) {
    this.#timeZone = name
    return this
  }

  /**
   * Sets the events to show. This replaces them, so calling it twice keeps only
   * the second list.
   */
  withData(data: Record<string, unknown>[]) {
    this.#data = data
    return this
  }

  /**
   * Selects roles for individual fields. A field left out uses the calendar's
   * display role. This replaces all previous selections.
   */
  setRoles(roles: GetFieldRoleSelectionsFor<readonly [Title, Start, End, AllDay, Status]>) {
    this.#roles = roles
    return this
  }

  /**
   * Sets what happens to a value that could not be converted. The default warns
   * on the console; a reporter may throw instead to fail loudly in development.
   */
  onDefect(reporter: DefectReporter) {
    this.#onDefect = reporter
    return this
  }

  /**
   * Works out the window the events fall in, for a calendar built without one.
   * It runs from the earliest start to the latest moment any event reaches,
   * which is its end where it has one and its start where it does not.
   *
   * It reads the converted events rather than the ones handed in, so every date
   * it sees is already an ISO string and a value that could not be converted is
   * already gone.
   *
   * Events with no usable dates leave the window at the present moment, which
   * draws today. That is a calendar with nothing in it rather than one that
   * could not be drawn.
   */
  #rangeOver(
    events: Record<string, unknown>[],
    startKey: string,
    endKey: string | undefined
  ): CalendarNode['range'] {
    const keys = endKey === undefined ? [startKey] : [startKey, endKey]
    const moments: number[] = []

    for (const event of events) {
      for (const key of keys) {
        const value = event[key]
        if (typeof value !== 'string') {
          continue
        }

        const at = new Date(value).getTime()
        if (!Number.isNaN(at)) {
          moments.push(at)
        }
      }
    }

    if (moments.length === 0) {
      const now = new Date().toISOString()
      return { start: now, end: now }
    }

    return {
      start: new Date(Math.min(...moments)).toISOString(),
      end: new Date(Math.max(...moments)).toISOString(),
    }
  }

  /**
   * Builds the calendar node, converting every value to what its field expects.
   *
   * Only the declared fields are read, so anything else on an event is ignored.
   * A field missing from an event, and a value that cannot be converted, are
   * both defects: the key is left off that event and reported, and the calendar
   * still draws.
   */
  [TO_NODE](ctx: RequestContext): CalendarNode {
    const title = this.#title[TO_NODE](ctx)
    const start = this.#start[TO_NODE](ctx)
    const end = this.#end?.[TO_NODE](ctx)
    const allDay = this.#allDay?.[TO_NODE](ctx)
    const status = this.#status?.[TO_NODE](ctx)

    // Each field converts its own value through `VALUE_FOR`, the same path
    // the table walks: a value that cannot be converted is left off the
    // event and reported, and the calendar still draws.
    const pairs = [
      { builder: this.#title, node: title as Field },
      { builder: this.#start, node: start as Field },
      ...(this.#end === undefined ? [] : [{ builder: this.#end, node: end as Field }]),
      ...(this.#allDay === undefined ? [] : [{ builder: this.#allDay, node: allDay as Field }]),
      ...(this.#status === undefined ? [] : [{ builder: this.#status, node: status as Field }]),
    ]

    const data = this.#data.map((event, index) => {
      const values: Record<string, unknown> = {}

      for (const { builder, node } of pairs) {
        const report: ReportDefect = (reason) => {
          this.#onDefect({
            index,
            field: node.name,
            kind: node.kind,
            value: event[node.name],
            reason,
          })
          return undefined
        }

        const role = this.#roles[node.name]
        const value = builder[VALUE_FOR]?.(
          event as never,
          node as never,
          report,
          (role === undefined ? undefined : { role }) as never
        )

        if (value !== undefined) {
          values[node.name] = value
        }
      }

      return values
    })

    return {
      kind: 'calendar',
      ...(Object.keys(this.#roles).length > 0 && { roles: this.#roles }),
      title,
      start,
      ...(end !== undefined && { end }),
      ...(allDay !== undefined && { allDay }),
      ...(status !== undefined && { status }),
      range: this.#range ?? this.#rangeOver(data, start.name, end?.name),
      ...(this.#timeZone !== undefined && { timeZone: this.#timeZone }),
      data,
    } satisfies CalendarNode
  }
}

/**
 * Defines a calendar from the fields holding an event's name and its start.
 */
export function calendar<const Title extends AnyFieldBuilder, const Start extends DateFieldBuilder>(
  title: Title,
  start: Start
) {
  return new CalendarBuilder(title, start)
}
