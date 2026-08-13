import { defineResource, fields, table } from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.number('id').setLabel('Order'),
  fields.text('customer').setLabel('Customer'),
  fields.text('status').setLabel('Status'),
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
