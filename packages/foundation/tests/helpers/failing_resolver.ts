/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ActionAddress, Handler, Resolver, ViewAddress, ZoneAddress } from '../../src/types.ts'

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

  async zone(_address: ZoneAddress): Promise<Handler | null> {
    throw this.#failure
  }

  async action(_address: ActionAddress): Promise<Handler | null> {
    throw this.#failure
  }
}
