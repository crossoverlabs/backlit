import { defineResource, fields, table } from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.number('id').setLabel('ID'),
  fields.text('reference').setLabel('Order'),
  fields.text('customer').setLabel('Customer'),
  fields.text('status').setLabel('Status'),
  fields
    .number('total')
    .setLabel('Total')
    .setFormat('currency'),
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
