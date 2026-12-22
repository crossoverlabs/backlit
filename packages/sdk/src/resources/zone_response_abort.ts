/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { Exception } from '@poppinss/exception'
import type { BacklitResponse } from '@usebacklit/protocol'

/**
 * Internal abort signal thrown by `ZoneEmbedBuilder` when an embedded zone
 * fails authentication or returns a non-success `BacklitResponse`. Caught by
 * `ViewDefinition.execute` and `ZoneDefinition.execute` to bubble the response
 * up to the caller.
 */
export class ZoneResponseAbort extends Exception {
  /**
   * The non-success Backlit response returned by the embedded zone.
   */
  readonly response: BacklitResponse

  /**
   * @param response - The non-success Backlit response to bubble up
   */
  constructor(response: BacklitResponse) {
    super('Embedded zone returned a non-success response')
    this.response = response
  }
}
