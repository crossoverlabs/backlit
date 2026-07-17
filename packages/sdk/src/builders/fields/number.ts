/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { NumberField, NumberFormats } from '@backlit/contract'
import type { Named, Nodeable } from '../../types.ts'
import { FIELD_NAME, TO_NODE } from '../../symbols.ts'

export class NumberFieldBuilder<Name extends string = string>
  implements Nodeable<NumberField>, Named<Name>
{
  #name: Name
  #label: string | undefined
  #format: NumberFormats | undefined
  #step: number | undefined

  static create<Name extends string>(name: Name) {
    return new NumberFieldBuilder(name)
  }

  constructor(name: Name) {
    this.#name = name
  }

  get [FIELD_NAME](): Name {
    return this.#name
  }

  useLabel(text: string) {
    this.#label = text
    return this
  }

  useFormat(format: NumberFormats) {
    this.#format = format
    return this
  }

  useStep(step: number) {
    this.#step = step
    return this
  }

  clone(): NumberFieldBuilder<Name> {
    const cloned = new NumberFieldBuilder(this.#name)
    cloned.#label = this.#label
    cloned.#format = this.#format
    cloned.#step = this.#step
    return cloned
  }

  [TO_NODE]() {
    return {
      kind: 'number',
      key: this.#name,
      label: this.#label ?? '',
      ...(this.#format !== undefined ? { format: this.#format } : {}),
      ...(this.#step !== undefined ? { step: this.#step } : {}),
    } satisfies NumberField
  }
}
