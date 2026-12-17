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
 * Reject every lookup with the supplied error to simulate a resource
 * that failed to load.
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
