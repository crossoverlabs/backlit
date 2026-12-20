/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { App, Context } from '../../src/main.ts'
import type { AdapterContract, HandlerResult } from '../../src/types.ts'

/**
 * Keep routes in memory and dispatch them through the mounted app.
 * Resolve the address and execute the returned handler.
 */
export class InMemoryAdapter implements AdapterContract {
  #app: App | undefined
  #routes = new Set<string>()

  attach(app: App) {
    this.#app = app
  }

  /**
   * Register a view or action route.
   */
  route(kind: 'view' | 'action', resource: string, name: string) {
    this.#routes.add(`${kind} ${resource}.${name}`)
    return this
  }

  /**
   * Run a registered route through the mounted app. Reject unknown routes
   * before they reach Backlit, as a framework router would.
   */
  async call(
    kind: 'view' | 'action',
    resource: string,
    name: string,
    ctx: Context,
    input?: unknown
  ): Promise<HandlerResult> {
    if (this.#app === undefined) {
      throw new TypeError('No App is mounted on the adapter')
    }
    if (!this.#routes.has(`${kind} ${resource}.${name}`)) {
      throw new TypeError(`No route for ${kind} "${resource}.${name}"`)
    }

    const resolved = await this.#app.resolve({ kind, resource, name, args: [] })
    if (resolved === null) {
      throw new TypeError(`Unknown ${kind} "${resource}.${name}"`)
    }

    ctx.isPublic = resolved.isPublic
    return resolved.execute(ctx, input)
  }
}
