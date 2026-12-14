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
 * The context of one call to a view, a zone or an action.
 *
 * The integration makes it. It calls `App.resolve` before the middleware
 * chain, and makes the context with `kind`, `resource`, `name`, `args` and
 * `isPublic`, so that a middleware knows the address. The core sets `args`
 * and `params` again before the handler runs.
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
 * A middleware adds a typed value by merging it into this class, in the
 * module that sets the value. A value that a chain may not set is optional,
 * such as `user`, and the code checks it:
 *
 * ```ts
 * declare module '@usebacklit/sdk' {
 *   interface Context {
 *     tenant?: Tenant
 *   }
 * }
 * ```
 *
 * A package or an app adds a method with `Context.macro`, and a getter with
 * `Context.getter`. It types each one in the same `declare module` block. A
 * singleton getter computes its value one time for each context. In the
 * example, `policy` is the code of the app that checks an ability:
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
   * The resource of the address.
   *
   * @example
   * ```ts
   * const isInvoices = ctx.resource === 'invoices'
   * ```
   */
  resource: string

  /**
   * The name of the view, the zone or the action in the resource.
   *
   * @example
   * ```ts
   * const address = `${ctx.resource}.${ctx.name}`
   * ```
   */
  name: string

  /**
   * The values of the params of the address, in their order. The core sets
   * it before the handler runs.
   *
   * @example
   * ```ts
   * const [invoiceId] = ctx.args
   * ```
   */
  args: string[]

  /**
   * The values of the params of the address, by the names that the handler
   * declares. The core fills it before the handler runs. It is empty before,
   * so a middleware reads each name as `string | undefined`. It has no
   * prototype, so a name that the handler does not declare, such as
   * `constructor`, gives `undefined`. A handler gets it typed from the names
   * of its params (`HandlerContext`).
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
   * Whether the view, the zone or the action runs with no user.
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
   * The person who makes the call. A middleware sets it.
   *
   * @example
   * ```ts
   * ctx.user = await findUser(ctx.http?.cookies.get('session'))
   * ```
   */
  user?: User

  /**
   * @param values - The protocol, the address and the transport data of the
   *   call, and the user when the integration knows it. `args` is empty when
   *   the integration does not give it.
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
     * An optional value stays unset when the integration does not give it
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
