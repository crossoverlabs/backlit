/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Field, GroupField } from '@backlit/contract'
import type { Prettify } from '@poppinss/types'

import type { FieldBuilderContract, Nodeable } from '../../types.ts'
import { FIELD_NAME, TO_NODE } from '../../symbols.ts'
import type { RequestContext } from '../../request_context.ts'

/** The configuration accepted by a group field. */
export type GroupFieldOptions = Prettify<Partial<Omit<GroupField, 'kind' | 'name' | 'fields'>>>

/** Builds several fields as one property of a record. */
export class GroupFieldBuilder<Name extends string = string>
  implements Nodeable<GroupField>, FieldBuilderContract<Name>
{
  #name: Name
  #fields: Nodeable<Field>[]
  #options: GroupFieldOptions

  constructor(name: Name, fields: Nodeable<Field>[], options: GroupFieldOptions = {}) {
    this.#name = name
    this.#fields = fields
    this.#options = options
  }

  get [FIELD_NAME](): Name {
    return this.#name
  }

  /** Returns a configured copy and leaves this field unchanged. */
  configure(options: GroupFieldOptions): GroupFieldBuilder<Name> {
    const cloned = this.clone()
    cloned.#options = { ...cloned.#options, ...options }
    return cloned
  }

  /** Returns an independent copy with the same fields and configuration. */
  clone(): GroupFieldBuilder<Name> {
    return new GroupFieldBuilder(this.#name, [...this.#fields], { ...this.#options })
  }

  [TO_NODE](ctx: RequestContext) {
    return {
      kind: 'group',
      name: this.#name,
      ...this.#options,
      label: this.#options.label ?? '',
      fields: this.#fields.map((field) => field[TO_NODE](ctx)),
    } satisfies GroupField
  }
}
