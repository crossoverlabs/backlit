/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { AnyFieldBuilder, FieldNameOf, PickedFields } from './types.ts'
import { FIELD_NAME } from './symbols.ts'

export class Resource<Name extends string, Fields extends readonly AnyFieldBuilder[]> {
  #name: Name
  #byName: Map<string, AnyFieldBuilder>

  static create<Name extends string, const Fields extends readonly AnyFieldBuilder[]>(
    name: Name,
    fields: Fields
  ) {
    return new Resource<Name, Fields>(name, fields)
  }

  constructor(name: Name, fields: Fields) {
    this.#name = name
    this.#byName = new Map()

    for (const field of fields) {
      const key = field[FIELD_NAME]
      if (this.#byName.has(key)) {
        throw new Error(`Duplicate field "${key}" defined on resource "${name}"`)
      }
      this.#byName.set(key, field)
    }
  }

  get name(): Name {
    return this.#name
  }

  pick<const Keys extends readonly FieldNameOf<Fields>[]>(
    ...keys: Keys
  ): PickedFields<Fields, Keys> {
    const picked = keys.map((key) => {
      const field = this.#byName.get(key)
      if (!field) {
        throw new Error(`Cannot pick unknown field "${key}" from resource "${this.#name}"`)
      }
      return field
    })

    return picked as PickedFields<Fields, Keys>
  }
}

export function defineResource<
  Name extends string,
  const Fields extends readonly AnyFieldBuilder[],
>(name: Name, fields: Fields) {
  return new Resource<Name, Fields>(name, fields)
}
