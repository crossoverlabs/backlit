/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { PeriodFilter } from '@backlit/contract'

import type { FilterBuilderContract, Nodeable } from '../../types.ts'
import { FILTER_NAME, FILTER_VALUE, PARSE, STRINGIFY, TO_NODE } from '../../symbols.ts'

/**
 * Builds a period filter: a calendar unit to bucket by, from the declared
 * units. The units are a type parameter, captured as literals by the factory,
 * so the parsed value is the union of what was declared — a filter declaring
 * `['week', 'month']` parses to `'week' | 'month'`, never the full set.
 */
export class PeriodFilterBuilder<
  Name extends string = string,
  Units extends readonly PeriodFilter['units'][number][] = readonly PeriodFilter['units'][number][],
>
  implements Nodeable<PeriodFilter>, FilterBuilderContract<Name, Units[number]>
{
  /** The filter's name, which is its key in the owning zone's URL namespace. */
  #name: Name

  /*
   * Puts the kind's parsed value on the instance type, so whatever reads this
   * filter's value reads the union of the declared units. Never assigned,
   * never read.
   */
  declare readonly [FILTER_VALUE]?: Units[number]

  /** The units the control offers. */
  #units: Units

  /** The label the control shows. */
  #label: string | undefined

  /**
   * Takes the filter's name and the units it offers.
   */
  constructor(name: Name, units: Units) {
    this.#name = name
    this.#units = units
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
   * Parses the raw URL value. The value must be one string naming a declared
   * unit — anything else parses to `undefined`.
   */
  [PARSE](raw: unknown): Units[number] | undefined {
    if (typeof raw !== 'string') {
      return undefined
    }

    return (this.#units as readonly string[]).includes(raw) ? (raw as Units[number]) : undefined
  }

  /** A unit is its own URL value. */
  [STRINGIFY](value: Units[number]): string {
    return value
  }

  /**
   * Builds the filter node. A filter with no label gets an empty one.
   */
  [TO_NODE]() {
    return {
      kind: 'period',
      name: this.#name,
      label: this.#label ?? '',
      units: [...this.#units],
    } satisfies PeriodFilter
  }
}
