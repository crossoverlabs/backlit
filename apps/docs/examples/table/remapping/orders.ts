import { defineResource, fields, table } from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.text('reference').useLabel('Order'),
  fields
    .number('total')
    .useLabel('Total')
    .useFormat('currency'),
  fields
    .boolean('paid')
    .useLabel('Paid')
    .useDisplayHint('badge'),
  fields
    .date('placedAt')
    .useLabel('Placed')
    .useFormat('date'),
])

orders.view('list', () =>
  table()
    .setFields(
      orders.pick('reference', 'total', 'paid', 'placedAt')
    )
    // [!code highlight:8]
    .withData([
      {
        reference: 'ORD-1042',
        total: '149.50',
        paid: 1,
        placedAt: 1_775_987_400_000,
      },
    ])
)

export default orders
