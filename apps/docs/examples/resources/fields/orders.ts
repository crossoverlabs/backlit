import { defineResource, fields, table } from '@backlit/sdk'

// [!code highlight:5]
const orders = defineResource('orders', [
  fields.number('id').setLabel('Order'),
  fields.text('customer').setLabel('Customer'),
  fields.date('placedAt').setLabel('Placed'),
])

orders.view('list', () =>
  table()
    .setFields(orders.pick('id', 'customer', 'placedAt'))
    .withData([])
)

export default orders
