/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { App, Context } from '../../src/main.ts'
import type { AdapterContract, CallResult } from '../../src/types.ts'

/**
 * An adapter that keeps its routes in memory, as a framework adapter keeps
 * the routes that it adds to its router. It keeps the `App` that `attach`
 * gets, and runs each call of a known route through that `App`, as an
 * integration does: `resolve` first, then `renderView` or `invokeAction`.
 */
export class FakeAdapter implements AdapterContract {
  #app: App | undefined
  #routes = new Set<string>()

  attach(app: App) {
    this.#app = app
  }

  /**
   * Adds the route of a view or of an action.
   */
  route(kind: 'view' | 'action', resource: string, name: string) {
    this.#routes.add(`${kind} ${resource}.${name}`)
    return this
  }

  /**
   * Runs the call of a route through the `App`, and gives its result. A
   * route that the adapter does not have rejects, as a router gives its own
   * `404` before Backlit runs.
   */
  async call(
    kind: 'view' | 'action',
    resource: string,
    name: string,
    ctx: Context,
    input?: unknown
  ): Promise<CallResult> {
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
