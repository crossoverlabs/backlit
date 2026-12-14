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
 * The debug logger of `sdk`. A developer turns it on with
 * `DEBUG=backlit:sdk`. A line gives the routes and the config of an adapter,
 * the roles of the remapper registry, and the role and the variant of each
 * field node. A line never gives the body, a cookie value, a header, the user
 * or the value of a record.
 */
export default createDebug('backlit:sdk')
