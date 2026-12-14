/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ActionAddress, Handler, Resolver, ViewAddress } from '../../src/types.ts'

/**
 * A resolver that keeps its views and actions in memory. A test adds the
 * handlers that it needs. It gives `null` for an address that it does not
 * know.
 */
export class FakeResolver implements Resolver {
  #views = new Map<string, Handler>()
  #actions = new Map<string, Handler>()

  addView(address: ViewAddress, handler: Handler) {
    this.#views.set(`${address.resource}.${address.view}`, handler)
    return this
  }

  addAction(address: ActionAddress, handler: Handler) {
    this.#actions.set(`${address.resource}.${address.action}`, handler)
    return this
  }

  async view(address: ViewAddress) {
    return this.#views.get(`${address.resource}.${address.view}`) ?? null
  }

  async action(address: ActionAddress) {
    return this.#actions.get(`${address.resource}.${address.action}`) ?? null
  }
}

/**
 * A resolver whose store fails, such as a resource that fails to load. Each
 * lookup rejects with the error that the test gives.
 */
export class FailingResolver implements Resolver {
  #failure: unknown

  constructor(failure: unknown) {
    this.#failure = failure
  }

  async view(_address: ViewAddress): Promise<Handler | null> {
    throw this.#failure
  }

  async action(_address: ActionAddress): Promise<Handler | null> {
    throw this.#failure
  }
}
