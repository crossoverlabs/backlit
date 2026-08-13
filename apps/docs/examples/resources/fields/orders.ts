import { defineResource, fields, table } from '@backlit/sdk'

// [!code highlight:5]
const orders = defineResource('orders', [
  fields.number('id').useLabel('Order'),
  fields.text('customer').useLabel('Customer'),
  fields.date('placedAt').useLabel('Placed'),
])

orders.view('list', () =>
  table()
    .setFields(orders.pick('id', 'customer', 'placedAt'))
    .withData([])
)

export default orders
