import { defineResource, fields, table } from '@backlit/sdk'

import { from } from '../data/query.ts'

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

export default orders
