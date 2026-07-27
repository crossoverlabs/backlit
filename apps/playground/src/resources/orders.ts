import { defineResource, fields, section, table, widgets, zone } from '@backlit/sdk'

import { from } from '../data/query.ts'

const money = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

const clock = new Intl.DateTimeFormat('en-US', { timeStyle: 'medium' })

/**
 * The order list. `customer` is a `ref` into the customers resource — each row
 * carries the related record's display name and id — alongside item counts, a
 * currency total, a toned status badge, and the date the order was placed. Rows
 * are read from `data/orders.json` through the query language, newest first.
 */
const orders = defineResource('orders', [
  fields.number('id').useLabel('ID'),
  fields.text('reference').useLabel('Order'),
  fields
    .ref('customer', { resource: 'customers', displayKey: 'name', linkIdentifier: 'id' })
    .useLabel('Customer'),
  fields.number('items').useLabel('Items').useFormat('integer'),
  fields.number('total').useLabel('Total').useFormat('currency'),
  fields
    .enum('status', [
      { value: 'pending', label: 'Pending', tone: 'warning' },
      { value: 'paid', label: 'Paid', tone: 'info' },
      { value: 'shipped', label: 'Shipped', tone: 'info' },
      { value: 'delivered', label: 'Delivered', tone: 'success' },
      { value: 'cancelled', label: 'Cancelled', tone: 'danger' },
    ])
    .useLabel('Status')
    .useDisplayHint('badge'),
  fields.date('placedAt').useLabel('Placed').useFormat('date'),
])

orders.view(
  'list',
  () => {
    const rows = from('orders').sort('placedAt', 'desc').all()

    return table()
      .setColumns(orders.pick('reference', 'customer', 'items', 'status', 'placedAt', 'total'))
      .withData(rows)
  },
  { title: 'Orders', description: 'Every order placed, and where it is in fulfilment.' }
)

/**
 * The orders overview: a band of figures over the fulfilment queue, each in its
 * own zone so either can reload without the other ([[0021]]).
 *
 * The view's own body is composition and nothing else — it declares the section
 * and the two boundaries, and queries nothing. That is the rule [[0056]] asks
 * authors to follow: composition runs on every request including a partial, so
 * anything that queries belongs inside a zone. Refreshing `figures` here costs
 * one section and one callback; the queue's rows are never read.
 *
 * Every value is formatted in the producer, because that is where the currency
 * and the locale are known; the widget carries the finished string.
 */
orders.view(
  'overview',
  () => {
    return section('Last 30 days')
      .useDescription('Every order placed this period, and what is still open.')
      .useContent([
        zone('figures', () => {
          const rows = from('orders').sort('placedAt').all()
          const revenue = rows.reduce((sum, row) => sum + (row.total as number), 0)
          const cancelled = rows.filter((row) => row.status === 'cancelled').length
          const open = rows.filter((row) => row.status === 'pending' || row.status === 'paid')

          return widgets.group([
            widgets
              .stat('Revenue', money.format(revenue))
              .useIcon('revenue')
              .useTone('success')
              // The clock is the visible proof a partial ran: refresh this zone
              // and only this line moves.
              .useDescription(`As of ${clock.format(new Date())}`, { icon: 'trending-up' })
              .usePoints(
                rows.map((row) => row.total as number),
                { label: 'By order date' }
              ),
            widgets
              .stat('Orders', String(rows.length))
              .useIcon('orders')
              .useDescription(`${open.length} still to ship`),
            widgets
              .stat('Average order', money.format(revenue / rows.length))
              .useIcon('payments')
              .useDescription('Per order this period'),
            widgets
              .stat('Cancelled', String(cancelled))
              .useIcon('activity')
              .useTone(cancelled > 0 ? 'danger' : 'neutral')
              .useDescription(cancelled > 0 ? 'Needs a look' : 'None this period'),
          ])
        }),
        zone('queue', () => {
          const outstanding = from('orders')
            .sort('placedAt')
            .all()
            .filter((row) => row.status === 'pending' || row.status === 'paid')

          return table()
            .setColumns(orders.pick('reference', 'customer', 'status', 'total'))
            .withData(outstanding)
        }),
      ])
  },
  { title: 'Overview', description: 'How the store performed over the last 30 days.' }
)

export default orders
