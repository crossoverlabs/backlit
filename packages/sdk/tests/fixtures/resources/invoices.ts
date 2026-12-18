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
 * Export a resource with a view, a zone and an action as the default export.
 */
const invoices = defineResource('invoices')

invoices
  .view('index')
  .public()
  .use(() => ({ kind: 'note', title: 'Invoices' }))

invoices
  .zone('payments', ['id'])
  .public()
  .use((ctx) => ({ kind: 'note', title: `Payments of invoice ${ctx.params.id}` }))

invoices
  .action('approve', ['id'])
  .public()
  .use((ctx) => ctx.refresh())

export default invoices
