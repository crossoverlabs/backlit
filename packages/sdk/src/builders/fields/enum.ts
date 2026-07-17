/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Cardinality, EnumField } from '@backlit/contract'
import type { Named, Nodeable } from '../../types.ts'
import { FIELD_NAME, TO_NODE } from '../../symbols.ts'

export class EnumFieldBuilder<Name extends string = string>
  implements Nodeable<EnumField>, Named<Name>
{
  #name: Name
  #options: EnumField['options']
  #label: string | undefined
  #displayHint: NonNullable<EnumField['displayHint']> | undefined
  #inputHint: NonNullable<EnumField['inputHint']> | undefined
  #cardinality: Cardinality | undefined

  static create<Name extends string>(name: Name, options: EnumField['options']) {
    return new EnumFieldBuilder(name, options)
  }

  constructor(name: Name, options: EnumField['options']) {
    this.#name = name
    this.#options = options
  }

  get [FIELD_NAME](): Name {
    return this.#name
  }

  useLabel(text: string) {
    this.#label = text
    return this
  }

  useDisplayHint(hint: NonNullable<EnumField['displayHint']>) {
    this.#displayHint = hint
    return this
  }

  useInputHint(hint: NonNullable<EnumField['inputHint']>) {
    this.#inputHint = hint
    return this
  }

  useCardinality(cardinality: Cardinality) {
    this.#cardinality = cardinality
    return this
  }

  clone(): EnumFieldBuilder<Name> {
    const cloned = new EnumFieldBuilder(this.#name, [...this.#options])
    cloned.#label = this.#label
    cloned.#displayHint = this.#displayHint
    cloned.#inputHint = this.#inputHint
    cloned.#cardinality = this.#cardinality
    return cloned
  }

  [TO_NODE]() {
    return {
      kind: 'enum',
      key: this.#name,
      label: this.#label ?? '',
      options: this.#options,
      ...(this.#displayHint !== undefined ? { displayHint: this.#displayHint } : {}),
      ...(this.#inputHint !== undefined ? { inputHint: this.#inputHint } : {}),
      ...(this.#cardinality !== undefined ? { cardinality: this.#cardinality } : {}),
    } satisfies EnumField
  }
}
