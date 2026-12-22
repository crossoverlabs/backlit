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
 * Register this module under another name, such as `customers`, to test
 * how the first lookup handles a mismatched resource name.
 */
const clients = defineResource('clients')

clients
  .view('index')
  .public()
  .use(() => blocks.callout('Clients'))

export default clients
