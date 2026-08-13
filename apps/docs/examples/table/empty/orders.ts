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
  table()
    .setFields(
      orders.pick('reference', 'customer', 'total')
    )
    // [!code highlight]
    .withData([])
)

export default orders
