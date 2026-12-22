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
// beacon-allow server/errors.md: "Throw a branded error for each failure that the consumer can catch and handle" — ZoneResponseAbort is an internal control-flow signal thrown by ZoneEmbedBuilder and caught by ViewDefinition.execute and ZoneDefinition.execute so embedded zones can abort Promise.all and bubble non-success BacklitResponse values; consumers do not catch it directly.
export class ZoneResponseAbort extends Exception {
  /**
   * The non-success Backlit response returned by the embedded zone.
   *
   * @example
   * ```ts
   * return error.response
   * ```
   */
  readonly response: BacklitResponse

  /**
   * @param zone - The `resource.zone` identifier of the embedded zone
   * @param response - The non-success Backlit response to bubble up
   *
   * @example
   * ```ts
   * throw new ZoneResponseAbort('invoices.payments', response)
   * ```
   */
  constructor(zone: string, response: BacklitResponse) {
    super(
      `Embedded zone "${zone}" returned a non-success "${response.type}" response (status ${response.status}). Render embedded zones inside a view or zone handler`
    )
    this.response = response
  }
}
