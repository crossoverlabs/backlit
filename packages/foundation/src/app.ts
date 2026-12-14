/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ErrorResponse } from '@usebacklit/protocol'

import packageJson from '../package.json' with { type: 'json' }
import type { Context } from './context.ts'
import debug from './debug.ts'
import type {
  ActionAddress,
  AdapterContract,
  CallResult,
  Resolution,
  Resolver,
  ViewAddress,
} from './types.ts'

/**
 * The core of Backlit. An adapter, an MCP server or an AI tool runs a view or
 * an action through its entry points. The resolver finds the handler of an
 * address, and the app runs it.
 *
 * The entry points do not run middleware. The integration calls `resolve`,
 * sets the address on the context, runs its middleware chain, and then calls
 * an entry point.
 *
 * ```ts
 * const app = new App(resolver)
 * app.mount(adonisjs(router, { middleware }))
 *
 * const result = await app.renderView(ctx, { resource: 'invoices', view: 'index' })
 * ```
 */
export class App {
  #resolver: Resolver

  constructor(resolver: Resolver) {
    this.#resolver = resolver
  }

  /**
   * An `error` response with the release version of the packages.
   */
  #error(status: number, message: string): ErrorResponse {
    return { backlit: packageJson.version, type: 'error', status, message }
  }

  /**
   * Gives this `App` to an adapter. The adapter adds its routes, or starts to
   * listen, and runs the calls that it gets through this `App`.
   */
  mount(adapter: AdapterContract): void {
    adapter.attach(this)
  }

  /**
   * Gives whether the address exists and whether it is public. It runs
   * nothing. The integration calls it before the middleware chain.
   */
  async resolve(kind: 'view', address: ViewAddress): Promise<Resolution>
  async resolve(kind: 'action', address: ActionAddress): Promise<Resolution>
  async resolve(
    ...[kind, address]: ['view', ViewAddress] | ['action', ActionAddress]
  ): Promise<Resolution> {
    const handler =
      kind === 'view' ? await this.#resolver.view(address) : await this.#resolver.action(address)
    return { isFound: handler !== null, isPublic: handler?.isPublic === true }
  }

  /**
   * Renders a view. It gives an `error` response with status `404` for an
   * address that the resolver does not know, and with status `401` for a
   * private view when `ctx.user` is not set. Otherwise it gives the result of
   * the view: one response, or a stream.
   */
  async renderView(ctx: Context, address: ViewAddress): Promise<CallResult> {
    const handler = await this.#resolver.view(address)
    if (handler === null) {
      debug('view "%s.%s" is not known, status 404', address.resource, address.view)
      return this.#error(404, `Unknown view "${address.resource}.${address.view}"`)
    }
    if (!handler.isPublic && ctx.user === undefined) {
      debug(
        'view "%s.%s" is private and the call has no user, status 401',
        address.resource,
        address.view
      )
      return this.#error(401, 'Sign in to see this view')
    }
    return await handler.call(ctx, undefined)
  }

  /**
   * Invokes an action with its input. The integration reads the input, such
   * as the body of an HTTP request, before it calls this method.
   *
   * It gives an `error` response with status `404` for an address that the
   * resolver does not know, and with status `401` for a private action when
   * `ctx.user` is not set. Otherwise it gives the result of the action: one
   * response, or a stream.
   */
  async invokeAction(ctx: Context, address: ActionAddress, input: unknown): Promise<CallResult> {
    const handler = await this.#resolver.action(address)
    if (handler === null) {
      debug('action "%s.%s" is not known, status 404', address.resource, address.action)
      return this.#error(404, `Unknown action "${address.resource}.${address.action}"`)
    }
    if (!handler.isPublic && ctx.user === undefined) {
      debug(
        'action "%s.%s" is private and the call has no user, status 401',
        address.resource,
        address.action
      )
      return this.#error(401, 'Sign in to run this action')
    }
    return await handler.call(ctx, input)
  }
}
