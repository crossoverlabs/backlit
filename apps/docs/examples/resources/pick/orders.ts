import { defineResource, fields, table } from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.number('id').useLabel('Order'),
  fields.text('customer').useLabel('Customer'),
  fields.text('status').useLabel('Status'),
])

orders.view('list', () =>
  table()
    // [!code highlight]
    .setFields(orders.pick('status', 'id'))
    .withData([
      { id: 42, customer: 'Acme', status: 'Open' },
    ])
)

export default orders
