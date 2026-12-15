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
 * A resource module as an app writes it: its default export is its
 * resource, with a view, a zone and an action.
 */
const invoices = defineResource('invoices')

invoices
  .view('index')
  .public()
  .use(() => note('Invoices'))

invoices
  .zone('payments', ['id'])
  .public()
  .use((ctx) => note(`Payments of invoice ${ctx.params.id}`))

invoices
  .action('approve', ['id'])
  .public()
  .use((ctx) => ctx.refresh())

export default invoices
