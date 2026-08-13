import { defineResource, fields, table } from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.text('reference').useLabel('Order'),
  fields.text('customer').useLabel('Customer'),
  fields
    .number('total')
    .useLabel('Total')
    .useFormat('currency'),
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
