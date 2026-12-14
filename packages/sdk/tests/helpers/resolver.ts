/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Handler, Resolver } from '../../src/main.ts'

/**
 * A resolver that keeps its views and actions in memory, as the views and
 * actions of an app. A test adds the handlers that it needs.
 */
export class FakeResolver implements Resolver {
  #views = new Map<string, Handler>()
  #actions = new Map<string, Handler>()

  addView(address: { resource: string; view: string }, handler: Handler) {
    this.#views.set(`${address.resource}.${address.view}`, handler)
    return this
  }

  addAction(address: { resource: string; action: string }, handler: Handler) {
    this.#actions.set(`${address.resource}.${address.action}`, handler)
    return this
  }

  async view(address: { resource: string; view: string }) {
    return this.#views.get(`${address.resource}.${address.view}`) ?? null
  }

  async action(address: { resource: string; action: string }) {
    return this.#actions.get(`${address.resource}.${address.action}`) ?? null
  }
}
