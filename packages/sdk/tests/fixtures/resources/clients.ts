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
 * Register this module under another name, such as `customers`, to test
 * how the first lookup handles a mismatched resource name.
 */
const clients = defineResource('clients')

clients
  .view('index')
  .public()
  .use(() => note('Clients'))

export default clients
