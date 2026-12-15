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
 * The bodyparser of a framework that fails to read the body for a reason that
 * is not about the body, such as a lost connection. It rejects with the error
 * that the test gives.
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
