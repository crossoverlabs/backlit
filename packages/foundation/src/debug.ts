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
 * Set `DEBUG=backlit:foundation` to log handler names, HTTP status codes and
 * errors. Avoid logging request data. Parser errors can include body
 * fragments, so log only their class for invalid requests.
 *
 * @example
 * ```ts
 * debug('unknown view "%s.%s" (404)', address.resource, address.view)
 * ```
 */
export default createDebug('backlit:foundation')
