/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { NumberField } from '@backlit/contract'
import type { Prettify } from '@poppinss/types'

import type { FieldBuilderContract, Nodeable } from '../../types.ts'
import { FIELD_NAME, FIELD_VALUE, TO_NODE } from '../../symbols.ts'

/** The configuration accepted by a number field. */
export type NumberFieldOptions = Prettify<Partial<Omit<NumberField, 'kind' | 'name'>>>

/** Builds a number field: a value shown as a number. */
export class NumberFieldBuilder<Name extends string = string>
  implements Nodeable<NumberField>, FieldBuilderContract<Name, number>
{
  #name: Name
  #options: NumberFieldOptions

  declare readonly [FIELD_VALUE]?: number

  constructor(name: Name, options: NumberFieldOptions = {}) {
    this.#name = name
    this.#options = options
  }

  get [FIELD_NAME](): Name {
    return this.#name
  }

  /** Returns a configured copy and leaves this field unchanged. */
  configure(options: NumberFieldOptions): NumberFieldBuilder<Name> {
    const cloned = this.clone()
    cloned.#options = { ...cloned.#options, ...options }
    return cloned
  }

  /** Returns an independent copy with the same configuration. */
  clone(): NumberFieldBuilder<Name> {
    return new NumberFieldBuilder(this.#name, { ...this.#options })
  }

  [TO_NODE]() {
    return {
      kind: 'number',
      name: this.#name,
      ...this.#options,
      label: this.#options.label ?? '',
    } satisfies NumberField
  }
}
