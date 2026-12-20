/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { InvalidArgumentsException } from '@poppinss/exception'
import type { StandardSchemaV1 } from '@standard-schema/spec'

import debug from '../debug.ts'
import type { DefinitionKind, InferActionInput } from '../types/resources.ts'
import { ActionDefinition } from './action_definition.ts'
import { ViewDefinition } from './view_definition.ts'
import { ZoneDefinition } from './zone_definition.ts'

/**
 * Use `defineResource` to group related views, zones and actions under a name
 * such as `invoices`. Each address starts with that name. A resource does not
 * require a database model.
 *
 * @example
 * ```ts
 * const invoices = defineResource('invoices')
 *
 * const show = invoices.view('show', ['id'])
 * const approve = invoices.action('approve', ['id'])
 *
 * show.use(async (ctx) => note.title(`Invoice ${ctx.params.id}`))
 * approve.use(async (ctx) => ctx.redirect(show, [ctx.params.id]))
 *
 * export default invoices
 * ```
 */
export class Resource<Name extends string = string> {
  /**
   * Resource name used at the start of each address.
   *
   * @example
   * ```ts
   * const resourceName = invoices.name
   * ```
   */
  readonly name: Name

  /**
   * Views indexed by name.
   */
  #views = new Map<string, ViewDefinition>()

  /**
   * Zones indexed by name.
   */
  #zones = new Map<string, ZoneDefinition>()

  /**
   * Actions indexed by name.
   */
  #actions = new Map<string, ActionDefinition>()

  /**
   * @param name - The name of the resource, the first part of each address
   *
   * @example
   * ```ts
   * const invoices = new Resource('invoices')
   * ```
   */
  constructor(name: Name) {
    this.name = name
  }

  /**
   * Throw `InvalidArgumentsException` for a duplicate name within the same kind
   * of definition.
   */
  #assertNewName(kind: DefinitionKind, definitions: Map<string, unknown>, name: string): void {
    if (definitions.has(name)) {
      throw new InvalidArgumentsException(
        `Cannot define the ${kind} "${name}" twice in the resource "${this.name}". Choose a unique name for each ${kind} in this resource`
      )
    }
  }

  /**
   * Define a view with required path parameters in declaration order. A
   * duplicate view name throws `InvalidArgumentsException`.
   *
   * @param name - The name of the view in the resource
   * @param params - Required path parameters in declaration order
   *
   * @example
   * ```ts
   * const show = invoices.view('show', ['id'])
   * ```
   */
  view<const Params extends readonly string[] = []>(
    name: string,
    params?: Params
  ): ViewDefinition<Params> {
    this.#assertNewName('view', this.#views, name)
    const definition = new ViewDefinition(this.name, name, params ?? ([] as unknown as Params))
    this.#views.set(name, definition as unknown as ViewDefinition)
    debug('resource "%s" defines the view "%s"', this.name, name)
    return definition
  }

  /**
   * Define a zone with required path parameters in declaration order. A
   * duplicate zone name throws `InvalidArgumentsException`.
   *
   * @param name - The name of the zone in the resource
   * @param params - Required path parameters in declaration order
   *
   * @example
   * ```ts
   * const payments = invoices.zone('payments', ['id'])
   * ```
   */
  zone<const Params extends readonly string[] = []>(
    name: string,
    params?: Params
  ): ZoneDefinition<Params> {
    this.#assertNewName('zone', this.#zones, name)
    const definition = new ZoneDefinition(this.name, name, params ?? ([] as unknown as Params))
    this.#zones.set(name, definition as unknown as ZoneDefinition)
    debug('resource "%s" defines the zone "%s"', this.name, name)
    return definition
  }

  /**
   * Define an action with required path parameters in declaration order and an
   * optional Standard Schema for its input. A duplicate action name throws
   * `InvalidArgumentsException`.
   *
   * @param name - The name of the action in the resource
   * @param params - Required path parameters in declaration order
   * @param schema - The Standard Schema that checks the input, such as a
   *   schema of zod or valibot
   *
   * @example
   * ```ts
   * const approve = invoices.action('approve', ['id'], z.object({ note: z.string() }))
   * ```
   */
  action<
    const Params extends readonly string[] = [],
    Schema extends StandardSchemaV1 | undefined = undefined,
  >(
    name: string,
    params?: Params,
    schema?: Schema
  ): ActionDefinition<Params, InferActionInput<Schema>> {
    this.#assertNewName('action', this.#actions, name)
    const definition = new ActionDefinition<Params, InferActionInput<Schema>>(
      this.name,
      name,
      params ?? ([] as unknown as Params),
      schema as StandardSchemaV1<unknown, InferActionInput<Schema>> | undefined
    )
    this.#actions.set(name, definition as unknown as ActionDefinition)
    debug(
      'resource "%s" defines the action "%s" %s',
      this.name,
      name,
      schema === undefined ? 'with no schema' : 'with a schema'
    )
    return definition
  }

  /**
   * Return the named view definition, or `null` if the view is missing.
   *
   * @param name - The name of the view in the resource
   *
   * @example
   * ```ts
   * const show = invoices.findView('show')
   * ```
   */
  findView(name: string): ViewDefinition | null {
    return this.#views.get(name) ?? null
  }

  /**
   * Return the named view or throw `InvalidArgumentsException` if it is
   * missing.
   *
   * @param name - The name of the view in the resource
   *
   * @example
   * ```ts
   * const show = invoices.findViewOrFail('show')
   * ```
   */
  findViewOrFail(name: string): ViewDefinition {
    const view = this.findView(name)
    if (view === null) {
      throw new InvalidArgumentsException(
        `Cannot find the view "${name}" in the resource "${this.name}". Define it with ".view()"`
      )
    }

    return view
  }

  /**
   * Return the named zone definition, or `null` if the zone is missing.
   *
   * @param name - The name of the zone in the resource
   *
   * @example
   * ```ts
   * const payments = invoices.findZone('payments')
   * ```
   */
  findZone(name: string): ZoneDefinition | null {
    return this.#zones.get(name) ?? null
  }

  /**
   * Return the named zone or throw `InvalidArgumentsException` if it is
   * missing.
   *
   * @param name - The name of the zone in the resource
   *
   * @example
   * ```ts
   * const payments = invoices.findZoneOrFail('payments')
   * ```
   */
  findZoneOrFail(name: string): ZoneDefinition {
    const zone = this.findZone(name)
    if (zone === null) {
      throw new InvalidArgumentsException(
        `Cannot find the zone "${name}" in the resource "${this.name}". Define it with ".zone()"`
      )
    }

    return zone
  }

  /**
   * Return the named action definition, or `null` if the action is missing.
   *
   * @param name - The name of the action in the resource
   *
   * @example
   * ```ts
   * const approve = invoices.findAction('approve')
   * ```
   */
  findAction(name: string): ActionDefinition | null {
    return this.#actions.get(name) ?? null
  }

  /**
   * Return the named action or throw `InvalidArgumentsException` if it is
   * missing.
   *
   * @param name - The name of the action in the resource
   *
   * @example
   * ```ts
   * const approve = invoices.findActionOrFail('approve')
   * ```
   */
  findActionOrFail(name: string): ActionDefinition {
    const action = this.findAction(name)
    if (action === null) {
      throw new InvalidArgumentsException(
        `Cannot find the action "${name}" in the resource "${this.name}". Define it with ".action()"`
      )
    }

    return action
  }
}

/**
 * Create a resource and export it as the module’s default export. A resource
 * does not require a database model.
 *
 * @param name - The name of the resource, the first part of each address
 *
 * @example
 * ```ts
 * const invoices = defineResource('invoices')
 * export default invoices
 * ```
 */
// oxlint-disable-next-line backlit/no-top-level-functions -- E-011 and T-069 settle `defineResource` as the name of the factory, so it cannot start with `create` or `make`
export function defineResource<const Name extends string>(name: Name): Resource<Name> {
  return new Resource(name)
}
