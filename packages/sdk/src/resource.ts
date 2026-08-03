/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { StandardSchemaV1 } from '@standard-schema/spec'

import { FIELD_NAME } from './symbols.ts'
import { RowViewDefinition, ViewDefinition } from './view_definition.ts'
import { ActionDefinition, RowActionDefinition } from './action_definition.ts'
import {
  E_DUPLICATE_ACTION,
  E_DUPLICATE_FIELD,
  E_DUPLICATE_VIEW,
  E_UNKNOWN_FIELD,
} from './errors.ts'
import type {
  ActionHandler,
  RowActionHandler,
  RowViewResolver,
  ExtractFieldNames,
  FieldBuilder,
  PickFieldBuilders,
  ViewResolver,
} from './types.ts'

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

  /**
   * The views registered on this resource, keyed by view id. Both kinds share
   * the map and the id space, since both are reached through the same address
   * ([[0093]]).
   */
  #views: Map<string, ViewDefinition<Name, string>>

  /** The actions registered on this resource, keyed by action id. Both kinds share it. */
  #actions: Map<string, ActionDefinition<Name, string, any>>

  /**
   * Takes the resource's name and its fields, refusing two fields under one
   * name.
   */
  constructor(name: Name, fields: Fields) {
    this.#name = name
    this.#fields = new Map()
    this.#views = new Map()
    this.#actions = new Map()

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
   * Returns one named field — `pick` for a single name, without the array
   * around it. It is how a field is reached for what it knows rather than to
   * be placed: `orders.get('status').getOptionValues()` hands a validator the
   * option set the field declares. Only names this resource has will compile.
   */
  get<Key extends ExtractFieldNames<Fields>>(key: Key): Extract<Fields[number], FieldBuilder<Key>> {
    const field = this.#fields.get(key)
    if (!field) {
      throw new E_UNKNOWN_FIELD([key, this.#name])
    }

    return field as Extract<Fields[number], FieldBuilder<Key>>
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
   * Registers a view addressed by a row — `resource/view/:id` ([[0093]]) — and
   * returns it. It registers the same way a collection view does and shares the
   * id space with them, since both are reached through the same address.
   *
   * Its resolver is handed a context whose `rowId` is a required value, so the
   * screen that exists to show one row is written as though it always has one,
   * which it does: a request naming no row never reaches it.
   *
   * The returned definition is what a relation names to say where it leads, and
   * only a row view can be named there — which is why holding on to it matters
   * more here than for a collection view.
   */
  rowView<Id extends string>(id: Id, resolver: RowViewResolver): RowViewDefinition<Name, Id> {
    if (this.#views.has(id)) {
      throw new E_DUPLICATE_VIEW([id, this.#name])
    }

    const definition = new RowViewDefinition(this.#name, id, resolver as ViewResolver)
    this.#views.set(id, definition)
    return definition
  }

  /**
   * Returns the view registered under this id, or `undefined` when there is
   * none. A request naming a view that does not exist is a not-found, so this
   * returns rather than throws.
   *
   * A row view comes back as one of these too, which is all a host needs: it
   * reads `needsRow` to judge the address ([[0093]]).
   */
  getView(id: string): ViewDefinition<Name, string> | undefined {
    return this.#views.get(id)
  }

  /**
   * Registers an action on this resource and returns it. Creating it is what
   * registers it, the same as a view. Hold on to the returned definition —
   * it is what a form is created from, and what carries the schema's input
   * type for the form to check its field names against ([[0083]]).
   */
  action<Id extends string, Schema extends StandardSchemaV1>(
    id: Id,
    schema: Schema,
    handler: ActionHandler<Schema>
  ): ActionDefinition<Name, Id, Schema> {
    if (this.#actions.has(id)) {
      throw new E_DUPLICATE_ACTION([id, this.#name])
    }

    const definition = new ActionDefinition(this.#name, id, schema, handler)
    this.#actions.set(id, definition)
    return definition
  }

  /**
   * Registers an action invoked against one row — update, archive, cancel
   * ([[0093]]) — and returns it. It shares the id space with plain actions,
   * since both are reached through the same address.
   *
   * Its handler is given a context whose `rowId` is a required value, so an
   * update is written as though it always knows what it updates, which it does:
   * an invocation naming no row never reaches it.
   *
   * The schema still describes only what was typed. The row is not in it and
   * should not be — a payload that could name its own row is a payload that can
   * be pointed at someone else's.
   */
  rowAction<Id extends string, Schema extends StandardSchemaV1>(
    id: Id,
    schema: Schema,
    handler: RowActionHandler<Schema>
  ): RowActionDefinition<Name, Id, Schema> {
    if (this.#actions.has(id)) {
      throw new E_DUPLICATE_ACTION([id, this.#name])
    }

    const definition = new RowActionDefinition(
      this.#name,
      id,
      schema,
      handler as ActionHandler<Schema>
    )
    this.#actions.set(id, definition)
    return definition
  }

  /**
   * Returns the action registered under this id, or `undefined` when there is
   * none. A request naming an action that does not exist is a not-found, so
   * this returns rather than throws.
   */
  getAction(id: string): ActionDefinition<Name, string, any> | undefined {
    return this.#actions.get(id)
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
