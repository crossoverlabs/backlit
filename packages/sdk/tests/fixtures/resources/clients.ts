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
 * A resource module whose resource is named `clients`. A map that gives it
 * under another key, such as `customers`, makes the first call throw.
 */
const clients = defineResource('clients')

clients
  .view('index')
  .public()
  .use(() => note('Clients'))

export default clients
