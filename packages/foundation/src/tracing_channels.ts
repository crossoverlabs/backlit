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
 * The trace of each HTTP call that `HttpKernel.handle` runs. A monitoring
 * tool, such as OpenTelemetry, subscribes to it and shows each call as a
 * span. For a call that gives one response, the span ends when `handle` gives
 * its reply. For a stream, it ends when the stream ends, is broken or is
 * cancelled. Each error that goes to `onError` is an `error` event.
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
