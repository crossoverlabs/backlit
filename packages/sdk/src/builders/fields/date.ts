/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { DateField, DateFormats } from '@backlit/contract'
import type { Named, Nodeable } from '../../types.ts'
import { FIELD_NAME, TO_NODE } from '../../symbols.ts'

export class DateFieldBuilder<Name extends string = string>
  implements Nodeable<DateField>, Named<Name>
{
  #name: Name
  #label: string | undefined
  #format: DateFormats | undefined
  #inputHint: NonNullable<DateField['inputHint']> | undefined

  static create<Name extends string>(name: Name) {
    return new DateFieldBuilder(name)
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

  useFormat(format: DateFormats) {
    this.#format = format
    return this
  }

  useInputHint(hint: NonNullable<DateField['inputHint']>) {
    this.#inputHint = hint
    return this
  }

  clone(): DateFieldBuilder<Name> {
    const cloned = new DateFieldBuilder(this.#name)
    cloned.#label = this.#label
    cloned.#format = this.#format
    cloned.#inputHint = this.#inputHint
    return cloned
  }

  [TO_NODE]() {
    return {
      kind: 'date',
      key: this.#name,
      label: this.#label ?? '',
      ...(this.#format !== undefined ? { format: this.#format } : {}),
      ...(this.#inputHint !== undefined ? { inputHint: this.#inputHint } : {}),
    } satisfies DateField
  }
}
