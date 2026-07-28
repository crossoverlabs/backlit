/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { FIELD_NAME } from './symbols.ts'
import { ViewDefinition } from './view_definition.ts'
import { E_DUPLICATE_FIELD, E_DUPLICATE_VIEW, E_UNKNOWN_FIELD } from './errors.ts'
import type { ExtractFieldNames, FieldBuilder, PickFieldBuilders, ViewResolver } from './types.ts'

/**
 * A named entity the app exposes — orders, customers, products. The name is how
 * a request addresses it.
 *
 * It declares the fields the entity has, and holds the views registered on it.
 * It never touches data: fetching belongs to a view's resolver or a zone's.
 */
export class Resource<Name extends string, Fields extends readonly FieldBuilder<string>[]> {
  /** The resource's name, which is how a request addresses it. */
  #name: Name

  /** The fields this resource has, keyed by field name. */
  #fields: Map<string, FieldBuilder<string>>

  /** The views registered on this resource, keyed by view id. */
  #views: Map<string, ViewDefinition<Name, string>>

  /**
   * Takes the resource's name and its fields, refusing two fields under one
   * name.
   */
  constructor(name: Name, fields: Fields) {
    this.#name = name
    this.#fields = new Map()
    this.#views = new Map()

    for (const field of fields) {
      const key = field[FIELD_NAME]
      if (this.#fields.has(key)) {
        throw new E_DUPLICATE_FIELD([key, name])
      }
      this.#fields.set(key, field)
    }
  }

  /**
   * The resource's name.
   */
  get name(): Name {
    return this.#name
  }

  /**
   * Returns the named fields, in the order they were asked for. Only names this
   * resource has will compile.
   */
  pick<const Keys extends readonly ExtractFieldNames<Fields>[]>(
    ...keys: Keys
  ): PickFieldBuilders<Fields, Keys> {
    const picked = keys.map((key) => {
      const field = this.#fields.get(key)
      if (!field) {
        throw new E_UNKNOWN_FIELD([key, this.#name])
      }
      return field
    })

    return picked as PickFieldBuilders<Fields, Keys>
  }

  /**
   * Registers a view on this resource and returns it. There is no separate
   * registration step — creating it is what registers it. Hold on to the
   * returned definition to reference this view from another one.
   */
  view<Id extends string>(id: Id, resolver: ViewResolver): ViewDefinition<Name, Id> {
    if (this.#views.has(id)) {
      throw new E_DUPLICATE_VIEW([id, this.#name])
    }

    const definition = new ViewDefinition(this.#name, id, resolver)
    this.#views.set(id, definition)
    return definition
  }

  /**
   * Returns the view registered under this id, or `undefined` when there is
   * none. A request naming a view that does not exist is a not-found, so this
   * returns rather than throws.
   */
  getView(id: string): ViewDefinition<Name, string> | undefined {
    return this.#views.get(id)
  }
}

/**
 * Defines a resource with its fields.
 */
export function defineResource<
  Name extends string,
  const Fields extends readonly FieldBuilder<string>[],
>(name: Name, fields: Fields) {
  return new Resource<Name, Fields>(name, fields)
}
