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
import type { Handler } from '@usebacklit/foundation/types'

import debug from '../debug.ts'
import type { DefinitionKind, InferActionInput } from '../types/resources.ts'
import { ActionDefinition } from './action_definition.ts'
import { ViewDefinition } from './view_definition.ts'
import { ZoneDefinition } from './zone_definition.ts'

/**
 * A named group of the views, the zones and the actions for one kind of
 * record, such as `invoices`. Its name is the first part of each address. It
 * is not tied to a model of a database. `defineResource` makes it.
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
   * The name of the resource, the first part of each address.
   *
   * @example
   * ```ts
   * const resourceName = invoices.name
   * ```
   */
  readonly name: Name

  /**
   * The views of the resource, by name
   */
  #views = new Map<string, Handler>()

  /**
   * The zones of the resource, by name
   */
  #zones = new Map<string, Handler>()

  /**
   * The actions of the resource, by name
   */
  #actions = new Map<string, Handler>()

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
   * Throws `InvalidArgumentsException` when the resource already defines a
   * view, a zone or an action with the name.
   */
  #assertNewName(kind: DefinitionKind, definitions: Map<string, unknown>, name: string): void {
    if (definitions.has(name)) {
      throw new InvalidArgumentsException(
        `Cannot define the ${kind} "${name}" twice in the resource "${this.name}". Give each ${kind} of a resource its own name`
      )
    }
  }

  /**
   * Defines a view of the resource, with the names of its params in their
   * order. Each param is required. It throws `InvalidArgumentsException`
   * when the resource already defines a view with the name.
   *
   * @param name - The name of the view in the resource
   * @param params - The names of the params of the view, in their order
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
    this.#views.set(name, definition)
    debug('resource "%s" defines the view "%s"', this.name, name)
    return definition
  }

  /**
   * Defines a zone of the resource, with the names of its params in their
   * order. Each param is required. It throws `InvalidArgumentsException`
   * when the resource already defines a zone with the name.
   *
   * @param name - The name of the zone in the resource
   * @param params - The names of the params of the zone, in their order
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
    this.#zones.set(name, definition)
    debug('resource "%s" defines the zone "%s"', this.name, name)
    return definition
  }

  /**
   * Defines an action of the resource, with the names of its params in
   * their order, and the Standard Schema that checks its input. Each param
   * is required. It throws `InvalidArgumentsException` when the resource
   * already defines an action with the name.
   *
   * @param name - The name of the action in the resource
   * @param params - The names of the params of the action, in their order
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
    this.#actions.set(name, definition)
    debug(
      'resource "%s" defines the action "%s" %s',
      this.name,
      name,
      schema === undefined ? 'with no schema' : 'with a schema'
    )
    return definition
  }

  /**
   * Gives the view with the name, or `null` when the resource has no such
   * view. The resolver of the app calls it, and the core runs the view as its
   * handler.
   *
   * @param name - The name of the view in the resource
   *
   * @example
   * ```ts
   * const show = invoices.findView('show')
   * ```
   */
  // beacon-allow server-api-design: the person settled on https://github.com/crossoverlabs/backlit/pull/146 that a lookup gives the definition itself as the handler, with no plain object from `toJSON()`
  findView(name: string): Handler | null {
    return this.#views.get(name) ?? null
  }

  /**
   * Gives the view with the name. It throws `InvalidArgumentsException` when
   * the resource has no such view.
   *
   * @param name - The name of the view in the resource
   *
   * @example
   * ```ts
   * const show = invoices.findViewOrFail('show')
   * ```
   */
  findViewOrFail(name: string): Handler {
    const handler = this.findView(name)
    if (handler === null) {
      throw new InvalidArgumentsException(
        `Cannot find the view "${name}" in the resource "${this.name}". Define it with ".view()"`
      )
    }

    return handler
  }

  /**
   * Gives the zone with the name, or `null` when the resource has no such
   * zone. The resolver of the app calls it, and the core runs the zone as its
   * handler.
   *
   * @param name - The name of the zone in the resource
   *
   * @example
   * ```ts
   * const payments = invoices.findZone('payments')
   * ```
   */
  // beacon-allow server-api-design: the person settled on https://github.com/crossoverlabs/backlit/pull/146 that a lookup gives the definition itself as the handler, with no plain object from `toJSON()`
  findZone(name: string): Handler | null {
    return this.#zones.get(name) ?? null
  }

  /**
   * Gives the zone with the name. It throws `InvalidArgumentsException` when
   * the resource has no such zone.
   *
   * @param name - The name of the zone in the resource
   *
   * @example
   * ```ts
   * const payments = invoices.findZoneOrFail('payments')
   * ```
   */
  findZoneOrFail(name: string): Handler {
    const handler = this.findZone(name)
    if (handler === null) {
      throw new InvalidArgumentsException(
        `Cannot find the zone "${name}" in the resource "${this.name}". Define it with ".zone()"`
      )
    }

    return handler
  }

  /**
   * Gives the action with the name, or `null` when the resource has no such
   * action. The resolver of the app calls it, and the core runs the action as its
   * handler.
   *
   * @param name - The name of the action in the resource
   *
   * @example
   * ```ts
   * const approve = invoices.findAction('approve')
   * ```
   */
  // beacon-allow server-api-design: the person settled on https://github.com/crossoverlabs/backlit/pull/146 that a lookup gives the definition itself as the handler, with no plain object from `toJSON()`
  findAction(name: string): Handler | null {
    return this.#actions.get(name) ?? null
  }

  /**
   * Gives the action with the name. It throws `InvalidArgumentsException` when
   * the resource has no such action.
   *
   * @param name - The name of the action in the resource
   *
   * @example
   * ```ts
   * const approve = invoices.findActionOrFail('approve')
   * ```
   */
  findActionOrFail(name: string): Handler {
    const handler = this.findAction(name)
    if (handler === null) {
      throw new InvalidArgumentsException(
        `Cannot find the action "${name}" in the resource "${this.name}". Define it with ".action()"`
      )
    }

    return handler
  }
}

/**
 * Defines a resource. The default export of a resource module is its
 * resource. A resource is not tied to a model of a database.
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
