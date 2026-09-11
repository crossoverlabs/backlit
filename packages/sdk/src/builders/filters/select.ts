/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Cardinality, FilterOption, SelectFilter } from '@backlit/contract'

import { FILTER_NAME, FILTER_VALUE, PARSE, STRINGIFY, TO_NODE } from '../../symbols.ts'
import type { CardinalityValue, FilterBuilderContract, Nodeable } from '../../types.ts'

/**
 * Builds a select filter: a choice from declared options, one or many.
 *
 * The options are a type parameter, captured as literals by the factory, so
 * the parsed value is the union of the declared option values — narrowed to
 * an array of them when the cardinality says many.
 */
export class SelectFilterBuilder<
  Name extends string = string,
  Options extends readonly FilterOption[] = readonly FilterOption[],
  Card extends Cardinality = 'one',
>
  implements
    Nodeable<SelectFilter>,
    FilterBuilderContract<Name, CardinalityValue<Options[number]['value'], Card>>
{
  /** The filter's name, which is its key in the owning zone's URL namespace. */
  #name: Name

  /*
   * Puts the kind's parsed value on the instance type, so whatever reads this
   * filter's value reads the union of the declared option values, or an array
   * of them. Never assigned, never read.
   */
  declare readonly [FILTER_VALUE]?: CardinalityValue<Options[number]['value'], Card>

  /** The options the value may take. */
  #options: Options

  /** The label the control shows. */
  #label: string | undefined

  /** Whether one option may be chosen, or several. */
  #cardinality: Cardinality | undefined

  /**
   * Takes the filter's name and the options it may take.
   */
  constructor(name: Name, options: Options) {
    this.#name = name
    this.#options = options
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
   * Sets whether one option may be chosen, or several. The cardinality is a
   * type parameter — it decides whether the filter parses to one value or an
   * array of them — so this hands the same builder back under the narrowed
   * type.
   */
  setCardinality<C extends Cardinality>(cardinality: C): SelectFilterBuilder<Name, Options, C> {
    this.#cardinality = cardinality
    return this as unknown as SelectFilterBuilder<Name, Options, C>
  }

  /**
   * Parses the raw URL value against the declared options.
   *
   * With one cardinality, the value must be one string naming a declared
   * option — anything else parses to `undefined`. With many, each member is
   * judged alone and the bad ones are dropped: a shared link with one stale
   * option and one valid one still filters by the valid one. A set with
   * nothing valid left parses to `undefined`.
   */
  [PARSE](raw: unknown): CardinalityValue<Options[number]['value'], Card> | undefined {
    type Parsed = CardinalityValue<Options[number]['value'], Card>
    const declared = new Set<string>(this.#options.map((option) => option.value))

    if (this.#cardinality === 'many') {
      const members = Array.isArray(raw) ? raw : [raw]
      const values = members.filter((value) => typeof value === 'string' && declared.has(value))
      return values.length > 0 ? (values as Parsed) : undefined
    }

    if (typeof raw !== 'string') {
      return undefined
    }

    return declared.has(raw) ? (raw as Parsed) : undefined
  }

  /** An option value is its own URL value; a many set is the array the URL repeats. */
  [STRINGIFY](value: CardinalityValue<Options[number]['value'], Card>): string | string[] {
    return value as string | string[]
  }

  /**
   * Builds the filter node. A filter with no label gets an empty one, and the
   * cardinality is left off entirely when it was never set.
   */
  [TO_NODE]() {
    return {
      kind: 'select',
      name: this.#name,
      label: this.#label ?? '',
      options: [...this.#options],
      ...(this.#cardinality !== undefined ? { cardinality: this.#cardinality } : {}),
    } satisfies SelectFilter
  }
}
