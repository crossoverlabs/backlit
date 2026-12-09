/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { HttpData, Protocol, StdioData, User } from './types.ts'

/**
 * The context of one call to a view or an action.
 *
 * The integration makes it. It calls `App.resolve` before the middleware
 * chain, and makes the context with `kind`, `resource`, `name` and
 * `isPublic`, so that a middleware knows the address.
 *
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
 */
export class Context {
  /** The protocol of the call, such as `'backlit'`. The integration sets it. */
  protocol: Protocol

  /** Whether the call renders a view or invokes an action. */
  kind: 'view' | 'action'

  /** The resource of the address. */
  resource: string

  /** The name of the view or the action in the resource. */
  name: string

  /** Whether the view or the action runs with no user. */
  isPublic: boolean

  /** Present when the call came over HTTP. A call never has both `http` and `stdio`. */
  http?: HttpData

  /** Present when the call came over stdio. A call never has both `http` and `stdio`. */
  stdio?: StdioData

  /** The person who makes the call. A middleware sets it. */
  user?: User

  constructor(values: {
    protocol: Protocol
    kind: 'view' | 'action'
    resource: string
    name: string
    isPublic: boolean
    http?: HttpData
    stdio?: StdioData
    user?: User
  }) {
    this.protocol = values.protocol
    this.kind = values.kind
    this.resource = values.resource
    this.name = values.name
    this.isPublic = values.isPublic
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
