import { defineResource, fields, table } from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.text('reference', { label: 'Order' }),
  fields.number('total', {
    label: 'Total',
    displayVariant: { kind: 'currency', currency: 'USD' },
  }),
  fields.boolean('paid', {
    label: 'Paid',
    displayVariant: 'badge',
  }),
  fields.date('placedAt', {
    label: 'Placed',
    displayVariant: 'date',
  }),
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
