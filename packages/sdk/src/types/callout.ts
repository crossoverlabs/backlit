/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Tone } from '@usebacklit/protocol'

/**
 * Configuration options for a callout block.
 *
 * @example
 * ```ts
 * const options: CalloutOptions = {
 *   description: 'Send a reminder to the customer.',
 *   tone: 'warning',
 * }
 * ```
 */
export type CalloutOptions = {
  /**
   * Supporting copy shown below the title.
   */
  description?: string

  /**
   * Semantic tone that sets the callout’s color.
   */
  tone?: Tone
}
