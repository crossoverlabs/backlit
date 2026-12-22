/*
 * @usebacklit/protocol
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Tone } from '../tones.ts'

/**
 * A callout block that highlights a short message on a page.
 *
 * ```json
 * { "kind": "callout", "title": "Payment overdue", "description": "Send a reminder to the customer.", "tone": "warning" }
 * ```
 */
export type CalloutBlock = {
  kind: 'callout'
  title: string
  /** Optional supporting copy shown below the title. */
  description?: string
  /** Semantic tone that sets the callout’s color. */
  tone?: Tone
}
