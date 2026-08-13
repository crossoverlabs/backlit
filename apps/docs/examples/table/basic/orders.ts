import { defineResource, fields, table } from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.text('reference').setLabel('Order'),
  fields.text('customer').setLabel('Customer'),
  fields
    .number('total')
    .setLabel('Total')
    .setFormat('currency'),
])

orders.view('list', () =>
  // [!code highlight:16]
  table()
    .setFields(
      orders.pick('reference', 'customer', 'total')
    )
    .withData([
      {
        reference: 'ORD-1042',
        customer: 'A. Customer',
        total: 149.5,
      },
      {
        reference: 'ORD-1043',
        customer: 'B. Customer',
        total: 89,
      },
    ])
)

export default orders
