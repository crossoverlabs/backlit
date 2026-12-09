/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/**
 * The person who makes the call. An app adds its fields by merging them into
 * this interface:
 *
 * ```ts
 * declare module '@usebacklit/sdk' {
 *   interface User {
 *     id: number
 *     email: string
 *   }
 * }
 * ```
 */
export interface User {}

/**
 * The data of a call that came over HTTP. The HTTP code of `foundation` gives
 * its members.
 */
export interface HttpData {}

/**
 * The data of a call that came over stdio. Its members are not settled yet.
 */
export interface StdioData {}

/**
 * The open registry of the protocols of a call. The transport and the
 * protocol are separate facts: MCP can come over HTTP or stdio, and HTTP can
 * carry the Backlit protocol or MCP.
 *
 * An integration adds the name of its protocol by merging it into this
 * interface:
 *
 * ```ts
 * declare module '@usebacklit/foundation' {
 *   interface Protocols {
 *     mcp: 'mcp'
 *   }
 * }
 * ```
 */
export interface Protocols {
  backlit: 'backlit'
}

/** The name of one protocol of the `Protocols` registry. */
export type Protocol = keyof Protocols

/**
 * The context of one call to a view or an action.
 *
 * The integration makes it. It calls `App.resolve` before the middleware
 * chain, and sets `kind`, `resource`, `name` and `isPublic`, so that a
 * middleware knows the address.
 *
 * A middleware adds a typed value by merging it into this interface, in the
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
export interface Context {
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
}
