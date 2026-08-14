/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { BooleanField } from '@backlit/contract'
import type { Prettify } from '@poppinss/types'

import type { FieldBuilderContract, Nodeable } from '../../types.ts'
import { FIELD_NAME, FIELD_VALUE, TO_NODE } from '../../symbols.ts'

/** The configuration accepted by a boolean field. */
export type BooleanFieldOptions = Prettify<Partial<Omit<BooleanField, 'kind' | 'name'>>>

/** Builds a boolean field: a value that is either true or false. */
export class BooleanFieldBuilder<Name extends string = string>
  implements Nodeable<BooleanField>, FieldBuilderContract<Name, boolean>
{
  #name: Name
  #options: BooleanFieldOptions

  declare readonly [FIELD_VALUE]?: boolean

  constructor(name: Name, options: BooleanFieldOptions = {}) {
    this.#name = name
    this.#options = options
  }

  get [FIELD_NAME](): Name {
    return this.#name
  }

  /** Returns a configured copy and leaves this field unchanged. */
  configure(options: BooleanFieldOptions): BooleanFieldBuilder<Name> {
    const cloned = this.clone()
    cloned.#options = { ...cloned.#options, ...options }
    return cloned
  }

  /** Returns an independent copy with the same configuration. */
  clone(): BooleanFieldBuilder<Name> {
    return new BooleanFieldBuilder(this.#name, { ...this.#options })
  }

  [TO_NODE]() {
    return {
      kind: 'boolean',
      name: this.#name,
      ...this.#options,
      label: this.#options.label ?? '',
    } satisfies BooleanField
  }
}
