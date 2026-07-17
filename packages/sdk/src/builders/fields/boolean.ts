/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { BooleanField } from '@backlit/contract'
import type { Named, Nodeable } from '../../types.ts'
import { FIELD_NAME, TO_NODE } from '../../symbols.ts'

export class BooleanFieldBuilder<Name extends string = string>
  implements Nodeable<BooleanField>, Named<Name>
{
  #name: Name
  #label: string | undefined
  #displayHint: NonNullable<BooleanField['displayHint']> | undefined
  #inputHint: NonNullable<BooleanField['inputHint']> | undefined

  static create<Name extends string>(name: Name) {
    return new BooleanFieldBuilder(name)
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

  useDisplayHint(hint: NonNullable<BooleanField['displayHint']>) {
    this.#displayHint = hint
    return this
  }

  useInputHint(hint: NonNullable<BooleanField['inputHint']>) {
    this.#inputHint = hint
    return this
  }

  clone(): BooleanFieldBuilder<Name> {
    const cloned = new BooleanFieldBuilder(this.#name)
    cloned.#label = this.#label
    cloned.#displayHint = this.#displayHint
    cloned.#inputHint = this.#inputHint
    return cloned
  }

  [TO_NODE]() {
    return {
      kind: 'boolean',
      key: this.#name,
      label: this.#label ?? '',
      ...(this.#displayHint !== undefined ? { displayHint: this.#displayHint } : {}),
      ...(this.#inputHint !== undefined ? { inputHint: this.#inputHint } : {}),
    } satisfies BooleanField
  }
}
