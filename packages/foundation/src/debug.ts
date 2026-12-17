/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { createDebug } from 'obug'

/**
 * The debug logger of `foundation`. A developer turns it on with
 * `DEBUG=backlit:foundation`. A line gives the address and the status of a
 * call, and for an error, its class and its message. A line never gives the
 * body, a cookie value, a header or the user.
 *
 * @example
 * ```ts
 * debug('view "%s.%s" is not known, status 404', address.resource, address.view)
 * ```
 */
export default createDebug('backlit:foundation')
