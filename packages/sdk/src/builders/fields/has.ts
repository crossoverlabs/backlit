/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { HasField } from '@backlit/contract'
import type { Prettify } from '@poppinss/types'

import { type LinkTarget } from '../link_target.ts'
import { FIELD_NAME, TO_NODE } from '../../symbols.ts'
import type { FieldBuilderContract, Nodeable } from '../../types.ts'

/** The configuration accepted by a has field. */
export type HasFieldOptions = Prettify<
  Partial<Omit<HasField, 'kind' | 'name' | 'displayKey' | 'displayVariant' | 'inputVariant'>> & {
    displayVariant?: LinkTarget
    inputVariant?: LinkTarget
  }
>

/** Builds a relation from records on another resource to this record. */
export class HasFieldBuilder<Name extends string = string>
  implements Nodeable<HasField>, FieldBuilderContract<Name>
{
  #name: Name
  #of: () => unknown
  #displayKey: string
  #options: HasFieldOptions

  constructor(name: Name, of: () => unknown, displayKey: string, options: HasFieldOptions = {}) {
    this.#name = name
    this.#of = of
    this.#displayKey = displayKey
    this.#options = options
  }

  get [FIELD_NAME](): Name {
    return this.#name
  }

  /** Returns a configured copy and leaves this field unchanged. */
  configure(options: HasFieldOptions): HasFieldBuilder<Name> {
    const cloned = this.clone()
    cloned.#options = { ...cloned.#options, ...options }
    return cloned
  }

  /** Returns an independent copy with the same declaration and configuration. */
  clone(): HasFieldBuilder<Name> {
    return new HasFieldBuilder(this.#name, this.#of, this.#displayKey, {
      ...this.#options,
    })
  }

  [TO_NODE]() {
    const { label, displayVariant, inputVariant, ...options } = this.#options

    return {
      kind: 'has',
      name: this.#name,
      ...options,
      label: label ?? '',
      displayKey: this.#displayKey,
      ...(displayVariant !== undefined ? { displayVariant: displayVariant[TO_NODE]() } : {}),
      ...(inputVariant !== undefined ? { inputVariant: inputVariant[TO_NODE]() } : {}),
    } satisfies HasField
  }
}
