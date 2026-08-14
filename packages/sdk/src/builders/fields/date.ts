/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { DateField } from '@backlit/contract'
import type { Prettify } from '@poppinss/types'

import type { FieldBuilderContract, Nodeable } from '../../types.ts'
import { FIELD_NAME, FIELD_VALUE, TO_NODE } from '../../symbols.ts'

/** The configuration accepted by a date field. */
export type DateFieldOptions = Prettify<Partial<Omit<DateField, 'kind' | 'name'>>>

/** Builds a date field: a point in time, sent as an ISO string. */
export class DateFieldBuilder<Name extends string = string>
  implements Nodeable<DateField>, FieldBuilderContract<Name, string>
{
  #name: Name
  #options: DateFieldOptions

  declare readonly [FIELD_VALUE]?: string

  constructor(name: Name, options: DateFieldOptions = {}) {
    this.#name = name
    this.#options = options
  }

  get [FIELD_NAME](): Name {
    return this.#name
  }

  /** Returns a configured copy and leaves this field unchanged. */
  configure(options: DateFieldOptions): DateFieldBuilder<Name> {
    const cloned = this.clone()
    cloned.#options = { ...cloned.#options, ...options }
    return cloned
  }

  /** Returns an independent copy with the same configuration. */
  clone(): DateFieldBuilder<Name> {
    return new DateFieldBuilder(this.#name, { ...this.#options })
  }

  [TO_NODE]() {
    return {
      kind: 'date',
      name: this.#name,
      ...this.#options,
      label: this.#options.label ?? '',
    } satisfies DateField
  }
}
