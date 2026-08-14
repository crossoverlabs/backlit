import { defineResource, fields, table } from '@backlit/sdk'

// [!code highlight:5]
const orders = defineResource('orders', [
  fields.number('id', { label: 'Order' }),
  fields.text('customer', { label: 'Customer' }),
  fields.date('placedAt', { label: 'Placed' }),
])

orders.view('list', () =>
  table()
    .setFields(orders.pick('id', 'customer', 'placedAt'))
    .withData([])
)

export default orders
