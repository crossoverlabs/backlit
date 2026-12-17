/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { BacklitResponse } from '@usebacklit/protocol'

/**
 * Each SSE event of the body of a reply, as the adapter writes it. It reads
 * the stream to its end.
 */
export async function readEvents(body: string | AsyncIterable<string>): Promise<string[]> {
  if (typeof body === 'string') {
    throw new TypeError('The reply is one response, not a stream')
  }
  const events: string[] = []
  for await (const event of body) {
    events.push(event)
  }
  return events
}

/**
 * One SSE event that holds a Backlit response.
 */
export function sseEvent(response: BacklitResponse): string {
  return `data: ${JSON.stringify(response)}\n\n`
}
