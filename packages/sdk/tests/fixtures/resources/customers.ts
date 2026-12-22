/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { blocks, defineResource } from '../../../src/main.ts'

/**
 * Requests for `invoices` should leave this resource unloaded.
 */
const customers = defineResource('customers')

customers
  .view('index')
  .public()
  .use(() => blocks.callout('Customers'))

export default customers
