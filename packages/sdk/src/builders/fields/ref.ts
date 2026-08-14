/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Cardinality, RefField } from '@backlit/contract'
import type { Prettify } from '@poppinss/types'

import { type LinkTarget } from '../link_target.ts'
import { type LookupTarget } from '../lookup_target.ts'
import { FIELD_NAME, FIELD_VALUE, TO_NODE } from '../../symbols.ts'
import type { CardinalityValue, FieldBuilderContract, Nodeable } from '../../types.ts'

/** The configuration accepted by a ref field. */
export type RefFieldOptions<Value = unknown> = Prettify<
  Partial<Omit<RefField, 'kind' | 'name' | 'displayKey' | 'displayVariant' | 'inputVariant'>> & {
    displayVariant?: LinkTarget
    inputVariant?: LookupTarget<Value>
  }
>

/** Gets the lookup value selected by a ref configuration. */
export type GetRefFieldValueFor<Options, Fallback = never> = Options extends {
  inputVariant: LookupTarget<infer Value>
}
  ? Value
  : Fallback

/** Gets the cardinality selected by a ref configuration. */
export type GetRefFieldCardinalityFor<
  Options,
  Fallback extends Cardinality = 'one',
> = Options extends { cardinality: infer Card extends Cardinality } ? Card : Fallback

/** Builds a relation from this record to another resource. */
export class RefFieldBuilder<
  Name extends string = string,
  Value = never,
  Card extends Cardinality = 'one',
>
  implements Nodeable<RefField>, FieldBuilderContract<Name, CardinalityValue<Value, Card>>
{
  #name: Name
  #to: () => unknown
  #displayKey: string
  #options: RefFieldOptions

  declare readonly [FIELD_VALUE]?: CardinalityValue<Value, Card>

  constructor(name: Name, to: () => unknown, displayKey: string, options: RefFieldOptions = {}) {
    this.#name = name
    this.#to = to
    this.#displayKey = displayKey
    this.#options = options
  }

  get [FIELD_NAME](): Name {
    return this.#name
  }

  /** Returns a configured copy and leaves this field unchanged. */
  configure<const Options extends RefFieldOptions>(
    options: Options
  ): RefFieldBuilder<
    Name,
    GetRefFieldValueFor<Options, Value>,
    GetRefFieldCardinalityFor<Options, Card>
  > {
    const cloned = this.clone()
    cloned.#options = { ...cloned.#options, ...options }
    return cloned as unknown as RefFieldBuilder<
      Name,
      GetRefFieldValueFor<Options, Value>,
      GetRefFieldCardinalityFor<Options, Card>
    >
  }

  /** Returns an independent copy with the same declaration and configuration. */
  clone(): RefFieldBuilder<Name, Value, Card> {
    return new RefFieldBuilder(this.#name, this.#to, this.#displayKey, {
      ...this.#options,
    }) as RefFieldBuilder<Name, Value, Card>
  }

  [TO_NODE]() {
    const { label, displayVariant, inputVariant, ...options } = this.#options

    return {
      kind: 'ref',
      name: this.#name,
      ...options,
      label: label ?? '',
      displayKey: this.#displayKey,
      ...(displayVariant !== undefined ? { displayVariant: displayVariant[TO_NODE]() } : {}),
      ...(inputVariant !== undefined ? { inputVariant: inputVariant[TO_NODE]() } : {}),
    } satisfies RefField
  }
}
