/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { BodyparserContract } from '../../src/types.ts'

/**
 * Simulate a read failure such as a lost connection. Reject with the error
 * supplied by the test, even if the request body is valid.
 */
export class FailingBodyparserAdapter implements BodyparserContract {
  #failure: unknown

  constructor(failure: unknown) {
    this.#failure = failure
  }

  async body(): Promise<unknown> {
    throw this.#failure
  }
}
