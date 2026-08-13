import { defineResource, fields, table } from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.text('reference').setLabel('Order'),
  fields
    .number('total')
    .setLabel('Total')
    .setFormat('currency'),
  fields
    .boolean('paid')
    .setLabel('Paid')
    .setDisplayHint('badge'),
  fields
    .date('placedAt')
    .setLabel('Placed')
    .setFormat('date'),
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
