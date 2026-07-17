/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { TextField, TextFormats } from '@backlit/contract'
import type { Named, Nodeable } from '../../types.ts'
import { FIELD_NAME, TO_NODE } from '../../symbols.ts'

export class TextFieldBuilder<Name extends string = string>
  implements Nodeable<TextField>, Named<Name>
{
  #name: Name
  #label: string | undefined
  #format: TextFormats | undefined
  #inputHint: NonNullable<TextField['inputHint']> | undefined

  static create<Name extends string>(name: Name) {
    return new TextFieldBuilder(name)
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

  useFormat(format: TextFormats) {
    this.#format = format
    return this
  }

  useInputHint(hint: NonNullable<TextField['inputHint']>) {
    this.#inputHint = hint
    return this
  }

  clone(): TextFieldBuilder<Name> {
    const cloned = new TextFieldBuilder(this.#name)
    cloned.#label = this.#label
    cloned.#format = this.#format
    cloned.#inputHint = this.#inputHint
    return cloned
  }

  [TO_NODE]() {
    return {
      kind: 'text',
      key: this.#name,
      label: this.#label ?? '',
      ...(this.#format !== undefined ? { format: this.#format } : {}),
      ...(this.#inputHint !== undefined ? { inputHint: this.#inputHint } : {}),
    } satisfies TextField
  }
}
