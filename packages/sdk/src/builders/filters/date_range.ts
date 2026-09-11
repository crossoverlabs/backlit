/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { DateRangeFilter } from '@backlit/contract'

import type { FilterBuilderContract, Nodeable } from '../../types.ts'
import { FILTER_NAME, FILTER_VALUE, PARSE, STRINGIFY, TO_NODE } from '../../symbols.ts'

/**
 * Reads one end of a range: a calendar date as `YYYY-MM-DD`, or `undefined`
 * when the text is not one. The pattern check keeps other layouts out. The
 * round trip through `Date` keeps impossible days out — the engine rolls a
 * day that overflows its month into the next one rather than refusing it, so
 * only a date that comes back out as it went in is real.
 */
function parseDay(text: string): string | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return undefined
  }

  const date = new Date(`${text}T00:00:00Z`)

  if (Number.isNaN(date.getTime())) {
    return undefined
  }

  return date.toISOString().slice(0, 10) === text ? text : undefined
}

/**
 * Builds a date-range filter: a period between two dates, either end open.
 * It parses to `{ from, to }` with at least one end set.
 */
export class DateRangeFilterBuilder<Name extends string = string>
  implements Nodeable<DateRangeFilter>, FilterBuilderContract<Name, { from?: string; to?: string }>
{
  /** The filter's name, which is its key in the owning zone's URL namespace. */
  #name: Name

  /*
   * Puts the kind's parsed value on the instance type, so whatever reads this
   * filter's value reads the range. Never assigned, never read.
   */
  declare readonly [FILTER_VALUE]?: { from?: string; to?: string }

  /** The label the control shows. */
  #label: string | undefined

  /**
   * Takes the filter's name.
   */
  constructor(name: Name) {
    this.#name = name
  }

  /**
   * The filter's name, exposed under a symbol so a declaration can be read by
   * name without that name colliding with anything on the node.
   */
  get [FILTER_NAME](): Name {
    return this.#name
  }

  /**
   * Sets the label the control shows.
   */
  setLabel(text: string) {
    this.#label = text
    return this
  }

  /**
   * Parses the raw URL value. The range is one value, written
   * `<from>..<to>` with each side a `YYYY-MM-DD` date — `..2026-03-01` and
   * `2026-03-01..` leave one end open. That written form is the contract with
   * the client, which encodes what its picker holds the same way.
   *
   * The whole value is dropped when either written side is not a date, when
   * both sides are empty, and when the ends are in the wrong order — half a
   * range the author never asked for is worse than none.
   */
  [PARSE](raw: unknown): { from?: string; to?: string } | undefined {
    if (typeof raw !== 'string') {
      return undefined
    }

    const sides = raw.trim().split('..')

    if (sides.length !== 2) {
      return undefined
    }

    // The defaults never apply — the length was just checked — they only say
    // so where the compiler can read it.
    const [start = '', end = ''] = sides
    const from = start === '' ? undefined : parseDay(start)
    const to = end === '' ? undefined : parseDay(end)

    // A written side that did not parse poisons the value; a side left open
    // does not. Telling the two apart is what the emptiness checks are for.
    if (start !== '' && from === undefined) {
      return undefined
    }

    if (end !== '' && to === undefined) {
      return undefined
    }

    if (from === undefined && to === undefined) {
      return undefined
    }

    if (from !== undefined && to !== undefined && from > to) {
      return undefined
    }

    return {
      ...(from !== undefined ? { from } : {}),
      ...(to !== undefined ? { to } : {}),
    }
  }

  /**
   * Writes the range as `<from>..<to>` with an open end empty, the form the
   * parse reads. Both ends open is no range, so it writes nothing.
   */
  [STRINGIFY](value: { from?: string; to?: string }): string {
    if (value.from === undefined && value.to === undefined) {
      return ''
    }

    return `${value.from ?? ''}..${value.to ?? ''}`
  }

  /**
   * Builds the filter node. A filter with no label gets an empty one.
   */
  [TO_NODE]() {
    return {
      kind: 'date-range',
      name: this.#name,
      label: this.#label ?? '',
    } satisfies DateRangeFilter
  }
}
