import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.text('reference', { label: 'Order' }),
  fields.number('total', {
    label: 'Total',
    format: 'currency',
    currency: 'USD',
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

orders.view('list').use(() =>
  // [!code highlight]
  blocks
    .table([
      {
        reference: 'ORD-1042',
        total: '149.50',
        paid: 1,
        placedAt: 1_775_987_400_000,
      },
    ])
    .setFields(
      orders.pick('reference', 'total', 'paid', 'placedAt')
    )
)

export default orders
