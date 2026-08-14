/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { TextField } from '@backlit/contract'
import type { Prettify } from '@poppinss/types'

import { type LookupTarget } from '../lookup_target.ts'
import type { FieldBuilderContract, Nodeable } from '../../types.ts'
import { FIELD_NAME, FIELD_VALUE, TO_NODE } from '../../symbols.ts'

/** The configuration accepted by a text field. */
export type TextFieldOptions = Prettify<
  Partial<Omit<TextField, 'kind' | 'name' | 'inputVariant'>> & {
    inputVariant?: 'input' | 'textarea' | LookupTarget<string>
  }
>

/** Builds a text field: a value shown as text. */
export class TextFieldBuilder<Name extends string = string>
  implements Nodeable<TextField>, FieldBuilderContract<Name, string>
{
  #name: Name
  #options: TextFieldOptions

  declare readonly [FIELD_VALUE]?: string

  constructor(name: Name, options: TextFieldOptions = {}) {
    this.#name = name
    this.#options = options
  }

  get [FIELD_NAME](): Name {
    return this.#name
  }

  /** Returns a configured copy and leaves this field unchanged. */
  configure(options: TextFieldOptions): TextFieldBuilder<Name> {
    const cloned = this.clone()
    cloned.#options = { ...cloned.#options, ...options }
    return cloned
  }

  /** Returns an independent copy with the same configuration. */
  clone(): TextFieldBuilder<Name> {
    return new TextFieldBuilder(this.#name, { ...this.#options })
  }

  [TO_NODE]() {
    const { label, inputVariant, ...options } = this.#options

    return {
      kind: 'text',
      name: this.#name,
      label: label ?? '',
      ...options,
      ...(inputVariant !== undefined
        ? {
            inputVariant: typeof inputVariant === 'string' ? inputVariant : inputVariant[TO_NODE](),
          }
        : {}),
    } satisfies TextField
  }
}
