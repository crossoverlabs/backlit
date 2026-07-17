/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Cardinality, RefField } from '@backlit/contract'
import type { Named, Nodeable } from '../../types.ts'
import { FIELD_NAME, TO_NODE } from '../../symbols.ts'

export class RefFieldBuilder<Name extends string = string>
  implements Nodeable<RefField>, Named<Name>
{
  #name: Name
  #target: RefField['target']
  #label: string | undefined
  #cardinality: Cardinality | undefined

  static create<Name extends string>(name: Name, target: RefField['target']) {
    return new RefFieldBuilder(name, target)
  }

  constructor(name: Name, target: RefField['target']) {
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

  clone(): RefFieldBuilder<Name> {
    const cloned = new RefFieldBuilder(this.#name, { ...this.#target })
    cloned.#label = this.#label
    cloned.#cardinality = this.#cardinality
    return cloned
  }

  [TO_NODE]() {
    return {
      kind: 'ref',
      key: this.#name,
      label: this.#label ?? '',
      target: this.#target,
      ...(this.#cardinality !== undefined ? { cardinality: this.#cardinality } : {}),
    } satisfies RefField
  }
}
