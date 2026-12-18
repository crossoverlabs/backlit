/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { BacklitResponse } from '@usebacklit/protocol'

import type { HandlerResult } from './types.ts'

/**
 * Check whether the result is a stream. In middleware, use this guard to
 * narrow the result of `await next()` before iterating over responses.
 *
 * @param result - A Backlit response or a stream of responses
 *
 * @example
 * ```ts
 * const result = await next()
 * if (isStream(result)) {
 *   return countResponses(result)
 * }
 * ```
 */
// beacon-allow server-code-placement: the rule allows only a factory as a top-level function. A middleware function imports `isStream(result)` as a function, and a class with only this static method breaks `typescript/no-extraneous-class`.
/* oxlint-disable-next-line backlit/no-top-level-functions -- a middleware function imports `isStream(result)` as a function. A class that holds only this method breaks `typescript/no-extraneous-class`. */
export function isStream(result: HandlerResult): result is AsyncIterable<BacklitResponse> {
  return Symbol.asyncIterator in result
}
