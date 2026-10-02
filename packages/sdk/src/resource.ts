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
import { ViewDefinition } from './view_definition.ts'
import { ZoneDefinition } from './zone_definition.ts'
import { ActionDefinition } from './action_definition.ts'
import { LookupDefinition } from './lookup_definition.ts'
import { GroupFieldBuilder } from './builders/fields/group.ts'
import {
  E_DUPLICATE_ACTION,
  E_DUPLICATE_FIELD,
  E_DUPLICATE_LOOKUP,
  E_DUPLICATE_VIEW,
  E_UNKNOWN_FIELD,
  E_DUPLICATE_ZONE_DEFINITION,
} from './errors.ts'
import type {
  AgentTool,
  ParamNames,
  StateAtoms,
  ExtractRecordOf,
  ExtractFieldByName,
  FieldBuilderContract,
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
export class Resource<
  Name extends string,
  Fields extends readonly FieldBuilderContract<string, unknown, never>[],
> {
  /** The resource's name, which is how a request addresses it. */
  #name: Name

  /** The fields this resource has, keyed by field name. */
  #fields: Map<string, FieldBuilderContract<string, unknown, never>>

  /** The views registered on this resource, keyed by view name. */
  #views: Map<string, ViewDefinition<Name, string, ParamNames>>

  /** The zones registered on this resource, keyed by zone name ([[0208]]). */
  #zones: Map<string, ZoneDefinition<Name, string, ParamNames, any, any, any>>

  /** The actions registered on this resource, keyed by action name. */
  #actions: Map<string, ActionDefinition<Name, string, any, ParamNames>>

  /** The lookups registered on this resource, keyed by lookup name. */
  #lookups: Map<
    string,
    LookupDefinition<
      Name,
      string,
      readonly FieldBuilderContract<string, unknown, never>[],
      ParamNames
    >
  >

  /**
   * Takes the resource's name and its fields, refusing two fields under one
   * name.
   */
  constructor(name: Name, fields: Fields) {
    this.#name = name
    this.#fields = new Map()
    this.#views = new Map()
    this.#zones = new Map()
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
   * Groups fields of this resource into one anonymous unit, for the
   * places that read several of them as one property — a relation's
   * display ([[0130]]). The group carries no name of its own; whoever
   * places it decides what it stands for.
   *
   * The members read this resource's record, which is what types their
   * callbacks: a member configured for a different record is refused
   * here, and an unannotated callback infers this record.
   */
  group(
    fields: FieldBuilderContract<string, unknown, ExtractRecordOf<Fields>>[]
  ): GroupFieldBuilder<'', ExtractRecordOf<Fields>> {
    return new GroupFieldBuilder<'', ExtractRecordOf<Fields>>('', fields)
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
   * A view that registers state atoms ([[0123]]) hands its resolver the
   * bindings on `view.state`, whose values live at the view scope of each
   * keyword's group.
   *
   * The resolver is attached with `use` ([[0195]]), so a view's constant has
   * its type before the resolver's body is read, and two views can reference
   * each other without an annotation.
   *
   * ```ts
   * customers.view('list').use((ctx, view) => { ... })
   * customers.view('detail', ['id']).use((ctx, view) => { ... })
   * customers.view('list', { filters, paginator }).use((ctx, view) => { ... })
   * customers.view('detail', ['id'], { filters }).use((ctx, view) => { ... })
   * ```
   */
  view<ViewName extends string>(name: ViewName): ViewDefinition<Name, ViewName>
  view<ViewName extends string, const Params extends ParamNames>(
    name: ViewName,
    params: Params
  ): ViewDefinition<Name, ViewName, Params>
  view<ViewName extends string, Atoms extends StateAtoms>(
    name: ViewName,
    atoms: Atoms
  ): ViewDefinition<Name, ViewName, readonly [], Atoms>
  view<ViewName extends string, const Params extends ParamNames, Atoms extends StateAtoms>(
    name: ViewName,
    params: Params,
    atoms: Atoms
  ): ViewDefinition<Name, ViewName, Params, Atoms>
  view(
    name: string,
    second?: ParamNames | StateAtoms,
    third?: StateAtoms
  ): ViewDefinition<Name, string, ParamNames, any> {
    if (this.#views.has(name)) {
      throw new E_DUPLICATE_VIEW([name, this.#name])
    }

    // Params are an array and atoms are an object, so the two optional
    // middles never look alike.
    const [params, atoms] = Array.isArray(second)
      ? [second as ParamNames, third]
      : [[] as ParamNames, second as StateAtoms | undefined]

    const definition = new ViewDefinition(this.#name, name, params, atoms)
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
   * Every view registered on this resource, in registration order. An agent
   * tool builder reads the list to find the views that carry agent options.
   */
  views(): ViewDefinition<Name, string, ParamNames>[] {
    return [...this.#views.values()]
  }

  /**
   * Registers a zone on this resource and returns it ([[0208]]): an
   * independent refresh unit that a view or another zone embeds with
   * `blocks.embed`. Creating it is what registers it, the same as a view.
   *
   * A zone declares params the same way a view does ([[0094]]), and its
   * resolver reads them from `ctx.paramValues`. A zone that registers state
   * atoms ([[0123]]) hands its resolver the bindings on `zone.state`, whose
   * values live under the zone's ID.
   *
   * ```ts
   * todos.zone('list', ['project']).use((ctx, zone, initial?: Todo[]) => { ... })
   * orders.zone('activity', ['id'], { filters }).use((ctx, zone) => { ... })
   * ```
   */
  zone<ZoneName extends string>(name: ZoneName): ZoneDefinition<Name, ZoneName>
  zone<ZoneName extends string, const Params extends ParamNames>(
    name: ZoneName,
    params: Params
  ): ZoneDefinition<Name, ZoneName, Params>
  zone<ZoneName extends string, Atoms extends StateAtoms>(
    name: ZoneName,
    atoms: Atoms
  ): ZoneDefinition<Name, ZoneName, readonly [], Atoms>
  zone<ZoneName extends string, const Params extends ParamNames, Atoms extends StateAtoms>(
    name: ZoneName,
    params: Params,
    atoms: Atoms
  ): ZoneDefinition<Name, ZoneName, Params, Atoms>
  zone(
    name: string,
    second?: ParamNames | StateAtoms,
    third?: StateAtoms
  ): ZoneDefinition<Name, string, ParamNames, any, any, any> {
    if (this.#zones.has(name)) {
      throw new E_DUPLICATE_ZONE_DEFINITION([name, this.#name])
    }

    const [params, atoms] = Array.isArray(second)
      ? [second as ParamNames, third]
      : [[] as ParamNames, second as StateAtoms | undefined]

    const definition = new ZoneDefinition(this.#name, name, params, atoms)
    this.#zones.set(name, definition)
    return definition
  }

  /**
   * Returns the zone registered under this name, or `undefined` when there is
   * none. A request naming a zone that does not exist is a not-found, so this
   * returns rather than throws.
   */
  getZone(name: string): ZoneDefinition<Name, string, ParamNames, any, any, any> | undefined {
    return this.#zones.get(name)
  }

  /** Every zone registered on this resource, in registration order. */
  zones(): ZoneDefinition<Name, string, ParamNames, any, any, any>[] {
    return [...this.#zones.values()]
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
   * The handler is attached with `use` ([[0195]]).
   *
   * ```ts
   * customers.action('create', schema).use(async (ctx) => { ... })
   * customers.action('update', ['id'], schema).use(async (ctx) => { ... })
   * ```
   */
  action<ActionName extends string, Schema extends StandardSchemaV1>(
    name: ActionName,
    schema: Schema
  ): ActionDefinition<Name, ActionName, Schema>
  action<
    ActionName extends string,
    const Params extends ParamNames,
    Schema extends StandardSchemaV1,
  >(
    name: ActionName,
    params: Params,
    schema: Schema
  ): ActionDefinition<Name, ActionName, Schema, Params>
  action(
    name: string,
    paramsOrSchema: ParamNames | StandardSchemaV1,
    maybeSchema?: StandardSchemaV1
  ): ActionDefinition<Name, string, any, ParamNames> {
    if (this.#actions.has(name)) {
      throw new E_DUPLICATE_ACTION([name, this.#name])
    }

    const [params, schema] = Array.isArray(paramsOrSchema)
      ? [paramsOrSchema as ParamNames, maybeSchema!]
      : [[] as ParamNames, paramsOrSchema as StandardSchemaV1]

    const definition = new ActionDefinition(this.#name, name, params, schema)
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
   * Every action registered on this resource, in registration order. An
   * agent tool builder reads the list to find the actions that carry agent
   * options.
   */
  actions(): ActionDefinition<Name, string, any, ParamNames>[] {
    return [...this.#actions.values()]
  }

  /**
   * Registers a lookup on this resource and returns it ([[0099]]). Creating it
   * is what registers it, the same as a view. Hold on to the returned
   * definition — it is what a consumer's `lookupVia` references, and what
   * carries the resolver's declared fields for the consumer's narrowing to
   * check against.
   *
   * The resolver is attached with `use` ([[0195]]) and is handed the builder
   * the definition mints, the same way a view resolver is handed its view
   * builder. The fields the resolver sets become the definition's declared
   * fields:
   *
   * ```ts
   * const customersLookup = customers.lookup('picker').use(async (ctx, lookup) => {
   *   return lookup
   *     .setFields(customers.pick('id', 'avatar', 'name'))
   *     .withData(await search(ctx.searchQuery))
   * })
   * ```
   *
   * A lookup that declares params ([[0154]]) reads their values from
   * `ctx.paramValues`, the same as a view. A consumer supplies the args from
   * the form:
   *
   * ```ts
   * const statesLookup = states.lookup('picker', { params: ['country'] }).use((ctx, lookup) => {
   *   return lookup
   *     .setFields(states.pick('code', 'name'))
   *     .withData(statesOf(ctx.paramValues.country))
   * })
   * ```
   */
  lookup<LookupName extends string>(
    name: LookupName
  ): LookupDefinition<Name, LookupName, readonly FieldBuilderContract<string, unknown, never>[]>
  lookup<LookupName extends string, const Params extends ParamNames>(
    name: LookupName,
    options: { params: Params }
  ): LookupDefinition<
    Name,
    LookupName,
    readonly FieldBuilderContract<string, unknown, never>[],
    Params
  >
  lookup(
    name: string,
    options?: { params: ParamNames }
  ): LookupDefinition<Name, string, any, ParamNames> {
    if (this.#lookups.has(name)) {
      throw new E_DUPLICATE_LOOKUP([name, this.#name])
    }

    const definition = new LookupDefinition(this.#name, name, options?.params ?? [])
    this.#lookups.set(name, definition)
    return definition
  }

  /**
   * Returns the lookup registered under this name, or `undefined` when there
   * is none. A request naming a lookup that does not exist is a not-found, so
   * this returns rather than throws.
   *
   * The definition carries its declared params, which is all a host needs: it
   * judges the address's arity against them before anything runs ([[0154]]).
   */
  getLookup(
    name: string
  ):
    | LookupDefinition<
        Name,
        string,
        readonly FieldBuilderContract<string, unknown, never>[],
        ParamNames
      >
    | undefined {
    return this.#lookups.get(name)
  }

  /**
   * Every lookup registered on this resource, in registration order. An agent
   * tool builder reads the list to find the lookups that carry agent options.
   */
  lookups(): LookupDefinition<
    Name,
    string,
    readonly FieldBuilderContract<string, unknown, never>[],
    ParamNames
  >[] {
    return [...this.#lookups.values()]
  }

  /**
   * The tools a model can call on this resource: one for each view, lookup,
   * and action that carries agent options, in registration order. A
   * resource with no agent options anywhere answers with an empty list.
   */
  toAgentTools(): AgentTool[] {
    return [...this.views(), ...this.lookups(), ...this.actions()]
      .map((definition) => definition.toAgentTool())
      .filter((tool) => tool !== undefined)
  }
}

/**
 * Defines a resource with its fields.
 */
export function defineResource<
  Name extends string,
  const Fields extends readonly FieldBuilderContract<string, unknown, never>[],
>(name: Name, fields: Fields) {
  return new Resource<Name, Fields>(name, fields)
}
