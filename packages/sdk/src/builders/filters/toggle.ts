/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ToggleFilter } from '@backlit/contract'

import type { FilterBuilderContract, Nodeable } from '../../types.ts'
import { FILTER_NAME, FILTER_VALUE, PARSE, STRINGIFY, TO_NODE } from '../../symbols.ts'

/**
 * Builds a toggle filter: a three-state control. It parses to `true`, to
 * `false`, or to `undefined` — and `undefined` is a state rather than a
 * failure, since not filtering is what the third position means.
 */
export class ToggleFilterBuilder<Name extends string = string>
  implements Nodeable<ToggleFilter>, FilterBuilderContract<Name, boolean>
{
  /** The filter's name, which is its key in the owning zone's URL namespace. */
  #name: Name

  /*
   * Puts the kind's parsed value on the instance type, so whatever reads this
   * filter's value reads a boolean. Never assigned, never read.
   */
  declare readonly [FILTER_VALUE]?: boolean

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
   * Parses the raw URL value. The strings `true` and `1` mean yes, `false`
   * and `0` mean no, in any letter case. Anything else — a repeated key, a
   * value of another type — parses to `undefined`, the not filtering state.
   */
  [PARSE](raw: unknown): boolean | undefined {
    if (typeof raw !== 'string') {
      return undefined
    }

    const flag = raw.trim().toLowerCase()

    if (flag === 'true' || flag === '1') {
      return true
    }

    if (flag === 'false' || flag === '0') {
      return false
    }

    return undefined
  }

  /** The flag's URL value is the spelling the parse reads first. */
  [STRINGIFY](value: boolean): string {
    return value ? 'true' : 'false'
  }

  /**
   * Builds the filter node. A filter with no label gets an empty one.
   */
  [TO_NODE]() {
    return {
      kind: 'toggle',
      name: this.#name,
      label: this.#label ?? '',
    } satisfies ToggleFilter
  }
}
