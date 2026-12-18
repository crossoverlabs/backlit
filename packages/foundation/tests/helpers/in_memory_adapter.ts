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
 * Resolve the address before calling `renderView` or `invokeAction`.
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

    if (kind === 'view') {
      const resolution = await this.#app.resolve('view', { resource, view: name, args: [] })
      ctx.isPublic = resolution.isPublic
      return this.#app.renderView(ctx, { resource, view: name, args: [] })
    }

    const resolution = await this.#app.resolve('action', { resource, action: name, args: [] })
    ctx.isPublic = resolution.isPublic
    return this.#app.invokeAction(ctx, { resource, action: name, args: [] }, input)
  }
}
