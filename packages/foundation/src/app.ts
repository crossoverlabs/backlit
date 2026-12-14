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
 * @example
 * ```ts
 * const app = new App(resolver)
 * app.mount(adonisjs(router, { middleware }))
 *
 * const result = await app.renderView(ctx, { resource: 'invoices', view: 'index' })
 * ```
 */
export class App {
  /**
   * Finds the handler of the address of each call
   */
  #resolver: Resolver

  /**
   * @param resolver - Finds the handler of the address of each call
   *
   * @example
   * ```ts
   * const app = new App(resolver)
   * ```
   */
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
   *
   * @param adapter - The integration that runs the calls of this `App`
   *
   * @example
   * ```ts
   * app.mount(adonisjs(router, { middleware }))
   * ```
   */
  mount(adapter: AdapterContract): void {
    adapter.attach(this)
  }

  /**
   * Gives whether the address exists and whether it is public. It runs
   * nothing. The integration calls it before the middleware chain.
   *
   * @param kind - Whether the address is of a view or of an action
   * @param address - The address of the view or of the action
   *
   * @example
   * ```ts
   * const { isFound, isPublic } = await app.resolve('view', { resource: 'invoices', view: 'index' })
   * ```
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
   *
   * @param ctx - The context of the call
   * @param address - The address of the view
   *
   * @example
   * ```ts
   * const result = await app.renderView(ctx, { resource: 'invoices', view: 'index' })
   * ```
   */
  async renderView(ctx: Context, address: ViewAddress): Promise<CallResult> {
    const handler = await this.#resolver.view(address)

    /**
     * The resolver does not know the view
     */
    if (handler === null) {
      debug('view "%s.%s" is not known, status 404', address.resource, address.view)
      return this.#error(404, `Unknown view "${address.resource}.${address.view}"`)
    }

    /**
     * A private view runs only for a call with a user
     */
    const isRefused = !handler.isPublic && ctx.user === undefined
    if (isRefused) {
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
   *
   * @param ctx - The context of the call
   * @param address - The address of the action
   * @param input - The input of the action, such as the body of an HTTP request
   *
   * @example
   * ```ts
   * const result = await app.invokeAction(ctx, { resource: 'invoices', action: 'delete' }, { id: 7 })
   * ```
   */
  async invokeAction(ctx: Context, address: ActionAddress, input: unknown): Promise<CallResult> {
    const handler = await this.#resolver.action(address)

    /**
     * The resolver does not know the action
     */
    if (handler === null) {
      debug('action "%s.%s" is not known, status 404', address.resource, address.action)
      return this.#error(404, `Unknown action "${address.resource}.${address.action}"`)
    }

    /**
     * A private action runs only for a call with a user
     */
    const isRefused = !handler.isPublic && ctx.user === undefined
    if (isRefused) {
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
