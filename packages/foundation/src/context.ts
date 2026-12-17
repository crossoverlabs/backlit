/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import Macroable from '@poppinss/macroable'

import type { HttpData, Protocol, StdioData, User } from './types.ts'

/**
 * A view, zone or action shares one context with its middleware. Before
 * running middleware, the integration calls `App.resolve` and sets `kind`,
 * `resource`, `name`, `args` and `isPublic`. Before invoking the handler,
 * Backlit sets `args` from the address and maps them to `params` by name.
 *
 * @example
 * ```ts
 * const ctx = new Context({
 *   protocol: 'backlit',
 *   kind: 'view',
 *   resource: 'invoices',
 *   name: 'index',
 *   isPublic: resolution.isPublic,
 * })
 * ```
 *
 * Declare context properties in the middleware module that sets them. Mark a
 * property as optional if some calls can skip that middleware.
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
 * per context. In this example, `policy` checks the user’s permissions.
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
   * The protocol of the call, such as `'backlit'`. The integration sets it.
   *
   * @example
   * ```ts
   * const isBacklitCall = ctx.protocol === 'backlit'
   * ```
   */
  protocol: Protocol

  /**
   * Whether the call renders a view, renders a zone or invokes an action.
   *
   * @example
   * ```ts
   * const isAction = ctx.kind === 'action'
   * ```
   */
  kind: 'view' | 'zone' | 'action'

  /**
   * Name of the resource handling the call.
   *
   * @example
   * ```ts
   * const isInvoices = ctx.resource === 'invoices'
   * ```
   */
  resource: string

  /**
   * Name of the view, zone or action within the resource.
   *
   * @example
   * ```ts
   * const address = `${ctx.resource}.${ctx.name}`
   * ```
   */
  name: string

  /**
   * Path arguments in declaration order. Middleware can read them before the
   * handler runs.
   *
   * @example
   * ```ts
   * const [invoiceId] = ctx.args
   * ```
   */
  args: string[]

  /**
   * Arguments keyed by parameter name. Middleware starts with an empty map.
   * Before calling the handler, Backlit populates the map using the handler’s
   * parameter names. The map has no prototype, so undeclared names such as
   * `constructor` return `undefined`. In a handler, `HandlerContext`
   * restricts access to the declared names.
   *
   * @example
   * ```ts
   * const invoiceId = ctx.params.id
   * ```
   */
  params: Record<string, string | undefined> = Object.create(null) as Record<
    string,
    string | undefined
  >

  /**
   * Whether guests can call the handler.
   *
   * @example
   * ```ts
   * const needsUser = !ctx.isPublic
   * ```
   */
  isPublic: boolean

  /**
   * Present when the call came over HTTP. A call never has both `http` and
   * `stdio`.
   *
   * @example
   * ```ts
   * const session = ctx.http?.cookies.get('session')
   * ```
   */
  http?: HttpData

  /**
   * Present when the call came over stdio. A call never has both `http` and
   * `stdio`.
   *
   * @example
   * ```ts
   * const isStdioCall = ctx.stdio !== undefined
   * ```
   */
  stdio?: StdioData

  /**
   * The authenticated user, usually set by middleware.
   *
   * @example
   * ```ts
   * ctx.user = await findUser(ctx.http?.cookies.get('session'))
   * ```
   */
  user?: User

  /**
   * @param values - Call address, protocol, transport data and optional user.
   *   If omitted, `args` defaults to an empty array.
   *
   * @example
   * ```ts
   * const ctx = new Context({
   *   protocol: 'backlit',
   *   kind: 'view',
   *   resource: 'invoices',
   *   name: 'index',
   *   isPublic: false,
   * })
   * ```
   */
  constructor(values: {
    protocol: Protocol
    kind: 'view' | 'zone' | 'action'
    resource: string
    name: string
    args?: string[]
    isPublic: boolean
    http?: HttpData
    stdio?: StdioData
    user?: User
  }) {
    super()
    this.protocol = values.protocol
    this.kind = values.kind
    this.resource = values.resource
    this.name = values.name
    this.args = values.args ?? []
    this.isPublic = values.isPublic

    /**
     * Leave optional properties absent unless the integration supplied them.
     */
    if (values.http !== undefined) {
      this.http = values.http
    }
    if (values.stdio !== undefined) {
      this.stdio = values.stdio
    }
    if (values.user !== undefined) {
      this.user = values.user
    }
  }
}
