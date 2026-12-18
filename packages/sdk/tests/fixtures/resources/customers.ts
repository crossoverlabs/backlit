/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { defineResource } from '../../../src/main.ts'

/**
 * Requests for `invoices` should leave this resource unloaded.
 */
const customers = defineResource('customers')

customers
  .view('index')
  .public()
  .use(() => ({ kind: 'note', title: 'Customers' }))

export default customers
