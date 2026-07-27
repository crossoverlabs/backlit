import { defineResource, fields, section, table, widgets } from '@backlit/sdk'

import { from } from '../data/query.ts'

const money = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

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
 * The orders overview: a band of figures over the fulfilment queue. It is the
 * composition a widget group exists for — the stats are one set, the section
 * names the band, and the table follows in document order.
 *
 * Every value is formatted here, in the producer, because that is where the
 * currency and the locale are known; the widget carries the finished string.
 */
orders.view(
  'overview',
  () => {
    const rows = from('orders').sort('placedAt').all()
    const revenue = rows.reduce((sum, row) => sum + (row.total as number), 0)
    const cancelled = rows.filter((row) => row.status === 'cancelled').length
    const outstanding = rows.filter((row) => row.status === 'pending' || row.status === 'paid')

    return section('Last 30 days')
      .useDescription('Every order placed this period, and what is still open.')
      .useContent([
        widgets.group([
          widgets
            .stat('Revenue', money.format(revenue))
            .useIcon('revenue')
            .useTone('success')
            .useDescription('Across every channel', { icon: 'trending-up' })
            .usePoints(
              rows.map((row) => row.total as number),
              { label: 'By order date' }
            ),
          widgets
            .stat('Orders', String(rows.length))
            .useIcon('orders')
            .useDescription(`${outstanding.length} still to ship`),
          widgets
            .stat('Average order', money.format(revenue / rows.length))
            .useIcon('payments')
            .useDescription('Per order this period'),
          widgets
            .stat('Cancelled', String(cancelled))
            .useIcon('activity')
            .useTone(cancelled > 0 ? 'danger' : 'neutral')
            .useDescription(cancelled > 0 ? 'Needs a look' : 'None this period'),
        ]),
        table()
          .setColumns(orders.pick('reference', 'customer', 'status', 'total'))
          .withData(outstanding),
      ])
  },
  { title: 'Overview', description: 'How the store performed over the last 30 days.' }
)

export default orders
