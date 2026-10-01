/*
 * @backlit/email-password-auth
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { createError } from '@poppinss/exception'

/**
 * Thrown when a session starts or ends for a request without HTTP. A session
 * lives in a cookie, and only an HTTP request has cookies.
 */
export const E_NO_HTTP_REQUEST = createError(
  'Cannot start or end a session for a request without HTTP.',
  'E_NO_HTTP_REQUEST'
)
