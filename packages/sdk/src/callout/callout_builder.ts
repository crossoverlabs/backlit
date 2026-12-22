/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Context } from '@usebacklit/foundation'
import type { CalloutBlock } from '@usebacklit/protocol'

import { TO_NODE } from '../symbols.ts'
import type { BlockBuilderContract, CalloutOptions } from '../types/main.ts'

/**
 * Builds a callout block that highlights a short message on a page.
 */
export class CalloutBuilder implements BlockBuilderContract<CalloutBlock> {
  /**
   * Heading shown in the callout.
   */
  #title: string

  /**
   * Optional description and tone settings.
   */
  #options: CalloutOptions

  /**
   * @param title - Heading shown in the callout
   * @param options - Optional description and semantic tone
   *
   * @example
   * ```ts
   * const callout = new CalloutBuilder('Payment overdue', {
   *   description: 'Send a reminder to the customer.',
   *   tone: 'warning',
   * })
   * ```
   */
  constructor(title: string, options: CalloutOptions = {}) {
    this.#title = title
    this.#options = { ...options }
  }

  /**
   * Returns an independent copy with the same title and options.
   *
   * @example
   * ```ts
   * const copy = callout.clone()
   * ```
   */
  clone(): CalloutBuilder {
    return new CalloutBuilder(this.#title, { ...this.#options })
  }

  /**
   * Build the protocol `CalloutBlock` node, omitting optional properties whose
   * value is `undefined`.
   *
   * @param _ctx - The request context for the view or zone being rendered
   *
   * @example
   * ```ts
   * const node = await callout[TO_NODE](ctx)
   * ```
   */
  // beacon-allow server-api-design: "turn it into a plain object with `toJSON()` before the package uses it" — Backlit block builders serialize asynchronously with request `Context` via `[TO_NODE](ctx)` rather than synchronous `toJSON()` so blocks can resolve request-scoped values and report defects.
  async [TO_NODE](_ctx: Context): Promise<CalloutBlock> {
    const { description, tone } = this.#options

    return {
      kind: 'callout',
      title: this.#title,
      ...(description !== undefined && { description }),
      ...(tone !== undefined && { tone }),
    }
  }
}
