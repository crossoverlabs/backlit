import { defineResource, fields, table } from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.number('id', { label: 'Order' }),
  fields.text('customer', { label: 'Customer' }),
  fields.text('status', { label: 'Status' }),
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
