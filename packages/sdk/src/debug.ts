/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { createDebug } from 'obug'

/**
 * Set `DEBUG=backlit:sdk` to log adapter routes and configuration, registered
 * roles, and the role and variant selected for each field. The logger omits
 * request bodies, cookie values, headers, users and record values.
 */
export default createDebug('backlit:sdk')
