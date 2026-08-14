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
import type { FilterBar } from './filter_bar.ts'
import { ViewDefinition } from './view_definition.ts'
import { ActionDefinition } from './action_definition.ts'
import { LookupDefinition } from './lookup_definition.ts'
import {
  E_DUPLICATE_ACTION,
  E_DUPLICATE_FIELD,
  E_DUPLICATE_LOOKUP,
  E_DUPLICATE_VIEW,
  E_UNKNOWN_FIELD,
} from './errors.ts'
import type {
  ParamNames,
  ExtractFieldByName,
  FieldBuilderContract,
  FilterBuilderContract,
  ViewResolver,
  ActionHandler,
  LookupResolver,
  PickFieldBuilders,
  ExtractFieldNames,
} from './types.ts'

/**
 * A named entity the app exposes — orders, customers, products. The name is how
 * a request addresses it.
 *
 * It declares the fields the entity has, and holds the views registered on it.
 * It never touches data: fetching belongs to a view's resolver or a zone's.
 */
export class Resource<Name extends string, Fields extends readonly FieldBuilderContract<string>[]> {
  /** The resource's name, which is how a request addresses it. */
  #name: Name

  /** The fields this resource has, keyed by field name. */
  #fields: Map<string, FieldBuilderContract<string>>

  /** The views registered on this resource, keyed by view name. */
  #views: Map<string, ViewDefinition<Name, string, ParamNames>>

  /** The actions registered on this resource, keyed by action name. */
  #actions: Map<string, ActionDefinition<Name, string, any, ParamNames>>

  /** The lookups registered on this resource, keyed by lookup name. */
  #lookups: Map<string, LookupDefinition<Name, string, readonly FieldBuilderContract<string>[]>>

  /**
   * Takes the resource's name and its fields, refusing two fields under one
   * name.
   */
  constructor(name: Name, fields: Fields) {
    this.#name = name
    this.#fields = new Map()
    this.#views = new Map()
    this.#actions = new Map()
    this.#lookups = new Map()

    for (const field of fields) {
      const fieldName = field[FIELD_NAME]
      if (this.#fields.has(fieldName)) {
        throw new E_DUPLICATE_FIELD([fieldName, name])
      }
      this.#fields.set(fieldName, field)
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
  pick<const Names extends readonly ExtractFieldNames<Fields>[]>(
    ...names: Names
  ): PickFieldBuilders<Fields, Names> {
    const picked = names.map((name) => {
      const field = this.#fields.get(name)
      if (!field) {
        throw new E_UNKNOWN_FIELD([name, this.#name])
      }
      return field
    })

    return picked as PickFieldBuilders<Fields, Names>
  }

  /**
   * Returns one named field — `pick` for a single name, without the array
   * around it. It is how a field is reached for what it knows rather than to
   * be placed: `orders.get('status').getOptionValues()` hands a validator the
   * options the field declares. Only names this resource has will compile.
   */
  get<FieldName extends ExtractFieldNames<Fields>>(
    name: FieldName
  ): ExtractFieldByName<Fields, FieldName> {
    const field = this.#fields.get(name)
    if (!field) {
      throw new E_UNKNOWN_FIELD([name, this.#name])
    }

    return field as ExtractFieldByName<Fields, FieldName>
  }

  /**
   * Registers a view on this resource and returns it. There is no separate
   * registration step — creating it is what registers it. Hold on to the
   * returned definition to reference this view from another one, or to point a
   * link at it.
   *
   * A view that declares params ([[0094]]) is scoped by them: its resolver
   * reads the values back as `ctx.paramValues`, typed from the declaration, and a
   * request that does not carry them never reaches it.
   *
   * A view that receives a filter bar hands its resolver the binding on
   * `view.filters`, whose values live in the top-level query namespace.
   *
   * ```ts
   * customers.view('list', (ctx, view) => { ... })
   * customers.view('detail', { params: ['id'] }, (ctx, view) => { ... })
   * customers.view('list', { filters: customerFilters }, (ctx, view) => { ... })
   * ```
   */
  view<ViewName extends string>(
    name: ViewName,
    resolver: ViewResolver<readonly []>
  ): ViewDefinition<Name, ViewName>
  view<
    ViewName extends string,
    const Params extends ParamNames = readonly [],
    Filters extends readonly FilterBuilderContract<string>[] = readonly [],
  >(
    name: ViewName,
    options: { params?: Params; filters?: FilterBar<Filters> },
    resolver: ViewResolver<Params, Filters>
  ): ViewDefinition<Name, ViewName, Params, Filters>
  view(
    name: string,
    optionsOrResolver: { params?: ParamNames; filters?: FilterBar } | ViewResolver<ParamNames, any>,
    maybeResolver?: ViewResolver<ParamNames, any>
  ): ViewDefinition<Name, string, ParamNames, any> {
    if (this.#views.has(name)) {
      throw new E_DUPLICATE_VIEW([name, this.#name])
    }

    const [params, filterBar, resolver] =
      typeof optionsOrResolver === 'function'
        ? [[] as ParamNames, undefined, optionsOrResolver]
        : [
            optionsOrResolver.params ?? ([] as ParamNames),
            optionsOrResolver.filters,
            maybeResolver!,
          ]

    const definition = new ViewDefinition(this.#name, name, params, resolver, filterBar)
    this.#views.set(name, definition)
    return definition
  }

  /**
   * Returns the view registered under this name, or `undefined` when there is
   * none. A request naming a view that does not exist is a not-found, so this
   * returns rather than throws.
   *
   * The definition carries its declared params, which is all a host needs: it
   * judges the address's arity against them before anything runs ([[0094]]).
   */
  getView(name: string): ViewDefinition<Name, string, ParamNames> | undefined {
    return this.#views.get(name)
  }

  /**
   * Registers an action on this resource and returns it. Creating it is what
   * registers it, the same as a view. Hold on to the returned definition —
   * it is what a form is created from, and what carries the schema's input
   * type for the form to check its field names against ([[0083]]).
   *
   * An action that declares params ([[0094]]) is scoped by them the same way a
   * view is. The handler reads the address values from `ctx.paramValues` and
   * validated data from `ctx.data`.
   *
   * ```ts
   * customers.action('create', schema, async (ctx) => { ... })
   * customers.action('update', { params: ['id'] }, schema, async (ctx) => { ... })
   * ```
   */
  action<ActionName extends string, Schema extends StandardSchemaV1>(
    name: ActionName,
    schema: Schema,
    handler: ActionHandler<Schema, readonly []>
  ): ActionDefinition<Name, ActionName, Schema>
  action<
    ActionName extends string,
    const Params extends ParamNames,
    Schema extends StandardSchemaV1,
  >(
    name: ActionName,
    options: { params: Params },
    schema: Schema,
    handler: ActionHandler<Schema, Params>
  ): ActionDefinition<Name, ActionName, Schema, Params>
  action(
    name: string,
    optionsOrSchema: { params: ParamNames } | StandardSchemaV1,
    schemaOrHandler: StandardSchemaV1 | ActionHandler<any, ParamNames>,
    maybeHandler?: ActionHandler<any, ParamNames>
  ): ActionDefinition<Name, string, any, ParamNames> {
    if (this.#actions.has(name)) {
      throw new E_DUPLICATE_ACTION([name, this.#name])
    }

    const [params, schema, handler] =
      typeof schemaOrHandler === 'function'
        ? [[] as ParamNames, optionsOrSchema as StandardSchemaV1, schemaOrHandler]
        : [
            (optionsOrSchema as { params: ParamNames }).params,
            schemaOrHandler as StandardSchemaV1,
            maybeHandler!,
          ]

    const definition = new ActionDefinition(this.#name, name, params, schema, handler)
    this.#actions.set(name, definition)
    return definition
  }

  /**
   * Returns the action registered under this name, or `undefined` when there
   * is none. A request naming an action that does not exist is a not-found, so
   * this returns rather than throws.
   */
  getAction(name: string): ActionDefinition<Name, string, any, ParamNames> | undefined {
    return this.#actions.get(name)
  }

  /**
   * Registers a lookup on this resource and returns it ([[0099]]). Creating it
   * is what registers it, the same as a view. Hold on to the returned
   * definition — it is what a consumer's `lookupVia` references, and what
   * carries the resolver's declared fields for the consumer's narrowing to
   * check against.
   *
   * The resolver is handed the builder the definition mints, the same way a
   * view resolver is handed its view builder:
   *
   * ```ts
   * const customersLookup = customers.lookup('picker', async (ctx, lookup) => {
   *   return lookup
   *     .setFields(customers.pick('id', 'avatar', 'name'))
   *     .withData(await search(ctx.searchQuery))
   * })
   * ```
   */
  lookup<
    LookupName extends string,
    const LookupFields extends readonly FieldBuilderContract<string>[],
  >(
    name: LookupName,
    resolver: LookupResolver<LookupFields>
  ): LookupDefinition<Name, LookupName, LookupFields> {
    if (this.#lookups.has(name)) {
      throw new E_DUPLICATE_LOOKUP([name, this.#name])
    }

    const definition = new LookupDefinition(this.#name, name, resolver)
    this.#lookups.set(name, definition)
    return definition
  }

  /**
   * Returns the lookup registered under this name, or `undefined` when there
   * is none. A request naming a lookup that does not exist is a not-found, so
   * this returns rather than throws.
   */
  getLookup(
    name: string
  ): LookupDefinition<Name, string, readonly FieldBuilderContract<string>[]> | undefined {
    return this.#lookups.get(name)
  }
}

/**
 * Defines a resource with its fields.
 */
export function defineResource<
  Name extends string,
  const Fields extends readonly FieldBuilderContract<string>[],
>(name: Name, fields: Fields) {
  return new Resource<Name, Fields>(name, fields)
}
