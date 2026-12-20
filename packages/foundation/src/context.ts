/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import Macroable from '@poppinss/macroable'

import type { HandlerKind, HttpData, User } from './types.ts'

/**
 * A view, zone or action shares one context with its middleware. Before
 * running middleware, the integration calls `App.resolve` and sets `kind`,
 * `resource`, `name`, `args` and `isPublic`.
 *
 * @example
 * ```ts
 * const ctx = new Context({
 *   kind: 'view',
 *   resource: 'invoices',
 *   name: 'index',
 *   isPublic: resolved.isPublic,
 * })
 * ```
 *
 * Declare context properties in the middleware module that sets them. Mark a
 * property as optional if some requests can skip that middleware.
 *
 * ```ts
 * declare module '@usebacklit/sdk' {
 *   interface Context {
 *     tenant?: Tenant
 *   }
 * }
 * ```
 *
 * Use `Context.macro` for methods and `Context.getter` for getters. Declare
 * their types in the same module augmentation. A singleton getter runs once
 * per context.
 *
 * ```ts
 * import { Context } from '@usebacklit/sdk'
 *
 * declare module '@usebacklit/sdk' {
 *   interface Context {
 *     can(ability: string): boolean
 *     locale: string
 *   }
 * }
 *
 * Context.macro('can', function (this: Context, ability: string) {
 *   return policy.allows(this.user, ability)
 * })
 *
 * Context.getter(
 *   'locale',
 *   function (this: Context) {
 *     return this.http?.headers.get('accept-language') ?? 'en'
 *   },
 *   true
 * )
 * ```
 */
export class Context extends Macroable {
  /**
   * Identifies the handler as a view, zone or action.
   */
  kind: HandlerKind

  /**
   * The name of the resource that defines the view, zone or action.
   */
  resource: string

  /**
   * Name of the view, zone or action within the resource.
   */
  name: string

  /**
   * Path arguments in declaration order. Middleware can read them before the
   * handler runs.
   */
  args: string[]

  /**
   * Arguments keyed by parameter name. Middleware starts with an empty map.
   * Before running the handler, the resolver populates the map using the
   * handler’s parameter names. The map has no prototype, so undeclared names
   * such as `constructor` return `undefined`.
   */
  params: Record<string, string | undefined> = Object.create(null) as Record<
    string,
    string | undefined
  >

  /**
   * Whether guests can run the handler.
   */
  isPublic: boolean

  /**
   * HTTP request data. Only available for HTTP requests.
   */
  http?: HttpData

  /**
   * The authenticated user, usually set by middleware.
   */
  user?: User

  /**
   * @param values - Handler address, transport data and optional user.
   *   If omitted, `args` defaults to an empty array.
   */
  constructor(values: {
    kind: HandlerKind
    resource: string
    name: string
    args?: string[]
    isPublic: boolean
    http?: HttpData
    user?: User
  }) {
    super()
    this.kind = values.kind
    this.resource = values.resource
    this.name = values.name
    this.args = values.args ?? []
    this.isPublic = values.isPublic

    if (values.http !== undefined) {
      this.http = values.http
    }
    if (values.user !== undefined) {
      this.user = values.user
    }
  }
}
