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
 * Thrown by `ctx.http.cookies.getOrFail` when the request does not have the
 * cookie. Args fill the message: the name of the cookie.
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
