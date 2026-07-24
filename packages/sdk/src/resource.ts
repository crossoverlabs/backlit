/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { FIELD_NAME } from './symbols.ts'
import { E_DUPLICATE_VIEW } from './errors.ts'
import { ViewDefinition } from './view_definition.ts'
import type {
  AnyFieldBuilder,
  FieldNameOf,
  PickedFields,
  ViewOptions,
  ViewResolver,
} from './types.ts'

export class Resource<Name extends string, Fields extends readonly AnyFieldBuilder[]> {
  #name: Name
  #byName: Map<string, AnyFieldBuilder>
  #views: Map<string, ViewDefinition<Name, string>>

  static create<Name extends string, const Fields extends readonly AnyFieldBuilder[]>(
    name: Name,
    fields: Fields
  ) {
    return new Resource<Name, Fields>(name, fields)
  }

  constructor(name: Name, fields: Fields) {
    this.#name = name
    this.#byName = new Map()
    this.#views = new Map()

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

  /**
   * Registers a view on this resource and returns it. Creating the view is what
   * registers it — there is no separate assembly step — and the returned
   * definition is a binding a cross-reference can point at.
   */
  view<Id extends string>(
    id: Id,
    resolver: ViewResolver,
    options?: ViewOptions
  ): ViewDefinition<Name, Id> {
    if (this.#views.has(id)) {
      throw new E_DUPLICATE_VIEW([id, this.#name])
    }

    const definition = new ViewDefinition(this.#name, id, resolver, options)
    this.#views.set(id, definition)
    return definition
  }

  /**
   * Looks up a registered view by id, or `undefined` if the resource has none.
   * A missing view is an ordinary request-time outcome, not an authoring error.
   */
  getView(id: string): ViewDefinition<Name, string> | undefined {
    return this.#views.get(id)
  }
}

export function defineResource<
  Name extends string,
  const Fields extends readonly AnyFieldBuilder[],
>(name: Name, fields: Fields) {
  return new Resource<Name, Fields>(name, fields)
}
