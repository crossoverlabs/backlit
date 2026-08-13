import { defineResource, fields, table } from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.number('id').useLabel('ID'),
  fields.text('reference').useLabel('Order'),
  fields.text('customer').useLabel('Customer'),
  fields.text('status').useLabel('Status'),
  fields
    .number('total')
    .useLabel('Total')
    .useFormat('currency'),
])

orders.view('list', () =>
  table()
    // [!code highlight]
    .setFields(orders.pick('reference', 'status', 'total'))
    .withData([
      {
        id: 42,
        reference: 'ORD-1042',
        customer: 'A. Customer',
        status: 'Shipped',
        total: 149.5,
      },
    ])
)

export default orders
