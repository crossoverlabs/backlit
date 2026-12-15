/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { BacklitResponse } from '@usebacklit/protocol'

import type { CallResult } from './types.ts'

/**
 * Tells a stream from one response, and narrows the type. A middleware uses it
 * to read the result of `next()`.
 *
 * @param result - The result of a call, such as the result of `next()`
 *
 * @example
 * ```ts
 * const result = await next()
 * if (isStream(result)) {
 *   return countResponses(result)
 * }
 * ```
 */
// beacon-allow server-code-placement: the rule allows only a factory as a top-level function. A middleware imports `isStream(result)` as a function, and a class with only this static method breaks `typescript/no-extraneous-class`.
/* oxlint-disable-next-line backlit/no-top-level-functions -- a middleware imports `isStream(result)` as a function. A class that holds only this method breaks `typescript/no-extraneous-class`. */
export function isStream(result: CallResult): result is AsyncIterable<BacklitResponse> {
  return Symbol.asyncIterator in result
}
