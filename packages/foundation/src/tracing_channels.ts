/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import diagnostics_channel from 'node:diagnostics_channel'

import type { HttpHandleTracingData } from './types.ts'

/**
 * Subscribe to this channel to trace HTTP requests as spans. For a single
 * response, the span ends when `HttpKernel.handle` returns the reply. For a
 * stream, it stays open until the stream finishes, fails or is cancelled.
 * Each error reported to `onError` produces an `error` event.
 *
 * @example
 * ```ts
 * import { tracingChannels } from '@usebacklit/foundation'
 *
 * tracingChannels.httpHandle.subscribe({
 *   start(data) {},
 *   end(data) {},
 *   asyncStart(data) {},
 *   asyncEnd(data) {},
 *   error(data) {},
 * })
 * ```
 */
export const httpHandle = diagnostics_channel.tracingChannel<HttpHandleTracingData>(
  'backlit.foundation.http.handle'
)
