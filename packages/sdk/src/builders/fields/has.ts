/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Cardinality, HasField, RelationTarget } from '@backlit/contract'
import type { Named, Nodeable } from '../../types.ts'
import { FIELD_NAME, TO_NODE } from '../../symbols.ts'

export class HasFieldBuilder<Name extends string = string>
  implements Nodeable<HasField>, Named<Name>
{
  #name: Name
  #target: RelationTarget
  #label: string | undefined
  #cardinality: Cardinality | undefined

  static create<Name extends string>(name: Name, target: RelationTarget) {
    return new HasFieldBuilder(name, target)
  }

  constructor(name: Name, target: RelationTarget) {
    this.#name = name
    this.#target = target
  }

  get [FIELD_NAME](): Name {
    return this.#name
  }

  useLabel(text: string) {
    this.#label = text
    return this
  }

  useCardinality(cardinality: Cardinality) {
    this.#cardinality = cardinality
    return this
  }

  clone(): HasFieldBuilder<Name> {
    const cloned = new HasFieldBuilder(this.#name, { ...this.#target })
    cloned.#label = this.#label
    cloned.#cardinality = this.#cardinality
    return cloned
  }

  [TO_NODE]() {
    return {
      kind: 'has',
      key: this.#name,
      label: this.#label ?? '',
      target: this.#target,
      ...(this.#cardinality !== undefined ? { cardinality: this.#cardinality } : {}),
    } satisfies HasField
  }
}
