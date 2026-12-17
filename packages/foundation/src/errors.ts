/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { createError } from '@poppinss/exception'

/**
 * `ctx.http.cookies.getOrFail(name)` throws this error if the request lacks
 * the named cookie. The message includes the cookie name.
 *
 * @example
 * ```ts
 * if (error instanceof errors.E_MISSING_COOKIE) {
 *   return redirectToLogin()
 * }
 * ```
 */
export const E_MISSING_COOKIE = createError<[name: string]>(
  'Missing cookie "%s"',
  'E_MISSING_COOKIE'
)
