/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { defineResource } from '../../../src/main.ts'
import { note } from '../../helpers/resources.ts'

/**
 * Requests for `invoices` should leave this resource unloaded.
 */
const customers = defineResource('customers')

customers
  .view('index')
  .public()
  .use(() => note('Customers'))

export default customers
