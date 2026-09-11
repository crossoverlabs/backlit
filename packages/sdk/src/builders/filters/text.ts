/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { TextFilter } from '@backlit/contract'

import type { FilterBuilderContract, Nodeable } from '../../types.ts'
import { FILTER_NAME, FILTER_VALUE, PARSE, STRINGIFY, TO_NODE } from '../../symbols.ts'

/**
 * Builds a text filter: a free-text match. It parses to the text itself.
 */
export class TextFilterBuilder<Name extends string = string>
  implements Nodeable<TextFilter>, FilterBuilderContract<Name, string>
{
  /** The filter's name, which is its key in the owning zone's URL namespace. */
  #name: Name

  /*
   * Puts the kind's parsed value on the instance type, so whatever reads this
   * filter's value reads a string. Never assigned, never read.
   */
  declare readonly [FILTER_VALUE]?: string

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
   * Parses the raw URL value. Anything that is not one string — a repeated
   * key, whatever else the transport held — is dropped rather than guessed
   * at. Whitespace around the text is removed, and a value that is only
   * whitespace parses to `undefined`: it filters nothing.
   */
  [PARSE](raw: unknown): string | undefined {
    if (typeof raw !== 'string') {
      return undefined
    }

    const text = raw.trim()
    return text === '' ? undefined : text
  }

  /** The text is its own URL value. */
  [STRINGIFY](value: string): string {
    return value
  }

  /**
   * Builds the filter node. A filter with no label gets an empty one.
   */
  [TO_NODE]() {
    return {
      kind: 'text',
      name: this.#name,
      label: this.#label ?? '',
    } satisfies TextFilter
  }
}
